import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { buildReport } from './xlsx-export.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const distPath = path.join(__dirname, 'dist');

// ---------------------------------------------------------------------------
// Настройки (всё секретное — только через переменные окружения Railway)
// ---------------------------------------------------------------------------
const BOT_TOKEN = process.env.BOT_TOKEN || ''; // токен из @BotFather. В код НЕ вписывать!
const BOT_USERNAME = (process.env.BOT_USERNAME || 'helperhubregion_bot').replace(/^@/, '');
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, ''); // https://ваш-домен — для кнопки «Открыть сайт» в боте
// Кто сразу получает роль «Следящий за происходящим»: ники Telegram (без @) или числовые id через запятую
const OWNER_TG = (process.env.OWNER_TG || '')
  .split(',')
  .map((s) => s.trim().replace(/^@/, '').toLowerCase())
  .filter(Boolean);

// Папка с данными ВНЕ кода. На Railway подключите Volume с Mount Path = /data
const DATA_DIR =
  process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, 'data'));
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const AVATAR_DIR = path.join(DATA_DIR, 'avatars');
fs.mkdirSync(BACKUP_DIR, { recursive: true });
fs.mkdirSync(AVATAR_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Хранилище данных сайта (хелперы, выговоры, логи)
// ---------------------------------------------------------------------------
let store = { rev: 0, updatedAt: 0, data: null };
try {
  store = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
} catch {
  /* первый запуск */
}

function writeAtomic(file, text) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

function persist() {
  writeAtomic(STATE_FILE, JSON.stringify(store));
  const day = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(BACKUP_DIR, `state-${day}.json`), JSON.stringify(store));
  const files = fs.readdirSync(BACKUP_DIR).sort();
  files.slice(0, Math.max(0, files.length - 14)).forEach((f) => fs.unlinkSync(path.join(BACKUP_DIR, f)));
}

// ---------------------------------------------------------------------------
// Пользователи сайта (администрация) и сессии
// ---------------------------------------------------------------------------
let db = { users: [], sessions: {}, loginLog: [] };
try {
  db = { users: [], sessions: {}, loginLog: [], ...JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')) };
} catch {
  /* первый запуск */
}
const saveDb = () => writeAtomic(USERS_FILE, JSON.stringify(db));

const ROLE_LEVEL = { watcher: 1, head: 2, supreme: 3 };
const ROLE_NAME = {
  watcher: 'Следящий за хелперами',
  head: 'Главный следящий за хелперами',
  supreme: 'Следящий за происходящим'
};
const SESSION_TTL = 60 * 24 * 60 * 60 * 1000;
const LOGIN_TTL = 10 * 60 * 1000;
const uid = () => crypto.randomBytes(8).toString('hex');

// одноразовые попытки входа (живут в памяти, 10 минут)
const logins = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of logins) if (now - v.createdAt > LOGIN_TTL) logins.delete(k);
  let dirty = false;
  for (const [t, s] of Object.entries(db.sessions)) {
    if (now - s.createdAt > SESSION_TTL) {
      delete db.sessions[t];
      dirty = true;
    }
  }
  if (dirty) saveDb();
}, 60 * 1000).unref();

const publicUser = (u) => ({
  id: u.id,
  nickname: u.nickname,
  username: u.username || null,
  firstName: u.firstName || '',
  roleKey: u.roleKey,
  status: u.status,
  avatar: u.avatarAt ? `/avatars/${u.tgId}.jpg?v=${u.avatarAt}` : null,
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt || null
});

function validNick(raw) {
  const nick = String(raw || '').trim().replace(/\s+/g, ' ');
  if (nick.length < 2 || nick.length > 24) return null;
  if (!/^[\p{L}\p{N}_. -]+$/u.test(nick)) return null;
  return nick;
}
const nickTaken = (nick, exceptId) =>
  db.users.some((u) => u.id !== exceptId && u.nickname.toLowerCase() === nick.toLowerCase());

function isOwner(tgUser) {
  return (
    OWNER_TG.includes(String(tgUser.id)) ||
    Boolean(tgUser.username && OWNER_TG.includes(tgUser.username.toLowerCase()))
  );
}

function createUser(tgUser, nickname) {
  const owner = isOwner(tgUser);
  // если владелец не задан и в базе пока никого нет — первый вошедший становится главным
  const bootstrap = db.users.length === 0 && OWNER_TG.length === 0;
  const user = {
    id: uid(),
    tgId: tgUser.id,
    username: tgUser.username || '',
    firstName: tgUser.first_name || '',
    nickname,
    roleKey: owner || bootstrap ? 'supreme' : 'watcher',
    status: owner || bootstrap ? 'approved' : 'pending',
    createdAt: Date.now(),
    avatarAt: 0
  };
  db.users.push(user);
  return user;
}

function deviceOf(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Браузер';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad|iOS/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'неизвестно';
  return `${browser} · ${os}`;
}

function openSession(user, req) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions[token] = { userId: user.id, createdAt: Date.now() };
  user.lastLoginAt = Date.now();
  db.loginLog = db.loginLog || [];
  db.loginLog.unshift({
    id: uid(),
    userId: user.id,
    nickname: user.nickname,
    at: Date.now(),
    ip: req?.ip || '',
    device: deviceOf(String(req?.get?.('user-agent') || ''))
  });
  db.loginLog = db.loginLog.slice(0, 300);
  saveDb();
  return token;
}

// ---------------------------------------------------------------------------
// Telegram Bot API (long polling — публичный вебхук не нужен)
// ---------------------------------------------------------------------------
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function tgCall(method, body) {
  const r = await fetch(`${TG_API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  return j.result;
}

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

async function say(chatId, text, withSite = true) {
  try {
    await tgCall('sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      ...(withSite && SITE_URL
        ? { reply_markup: { inline_keyboard: [[{ text: 'Открыть сайт', url: SITE_URL }]] } }
        : {})
    });
  } catch (e) {
    console.error('sendMessage failed:', e.message);
  }
}

// сохраняет аватарку Telegram в файл; возвращает true, если получилось
async function saveAvatar(tgId) {
  try {
    const photos = await tgCall('getUserProfilePhotos', { user_id: tgId, limit: 1 });
    const sizes = photos.photos?.[0];
    if (!sizes?.length) return false;
    const pick = sizes.find((s) => s.width >= 300) || sizes[sizes.length - 1];
    const file = await tgCall('getFile', { file_id: pick.file_id });
    const r = await fetch(`https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`);
    if (!r.ok) return false;
    fs.writeFileSync(path.join(AVATAR_DIR, `${tgId}.jpg`), Buffer.from(await r.arrayBuffer()));
    return true;
  } catch (e) {
    console.error('avatar failed:', e.message);
    return false;
  }
}

async function onStart(msg, payload) {
  const from = msg.from;
  const chatId = msg.chat.id;
  const name = esc(from.first_name || 'друг');

  if (!payload) {
    await say(
      chatId,
      `<b>HELPER HUB</b>\n\nПривет, ${name}! Этот бот нужен только для входа на сайт.\nОткройте сайт и нажмите «Войти через Telegram».`
    );
    return;
  }

  const attempt = logins.get(payload);
  if (!attempt || Date.now() - attempt.createdAt > LOGIN_TTL) {
    await say(chatId, 'Эта ссылка устарела. Вернитесь на сайт и нажмите «Войти через Telegram» ещё раз.', false);
    return;
  }

  const tgUser = { id: from.id, username: from.username || '', first_name: from.first_name || '' };
  attempt.tg = tgUser;
  const gotAvatar = await saveAvatar(from.id);
  let user = db.users.find((u) => u.tgId === from.id);

  if (user) {
    user.username = tgUser.username;
    user.firstName = tgUser.first_name;
    if (gotAvatar) user.avatarAt = Date.now();
    saveDb();
    attempt.userId = user.id;
    attempt.status = 'done';
  } else if (attempt.nick) {
    user = createUser(tgUser, attempt.nick);
    if (gotAvatar) user.avatarAt = Date.now();
    saveDb();
    attempt.userId = user.id;
    attempt.status = 'done';
  } else {
    // новый человек без ника: просим ввести ник на сайте
    attempt.gotAvatar = gotAvatar;
    attempt.avatarPreview = gotAvatar ? `/avatars/${from.id}.jpg?v=${Date.now()}` : null;
    attempt.status = 'need_nick';
  }

  if (attempt.status === 'need_nick') {
    await say(
      chatId,
      `Привет, ${name}! Аватарку получил.\n\nОсталось вернуться на сайт и ввести ник — например, Panic, Lana или Temich.`,
      false
    );
  } else if (user.status === 'approved') {
    await say(chatId, `Готово, ${name}! Вход подтверждён.\nВозвращайтесь на сайт — он уже открыт.`);
  } else if (user.status === 'rejected') {
    await say(chatId, 'Заявка на доступ была отклонена. Обратитесь к главному следящему.', false);
  } else {
    await say(chatId, `Заявка отправлена, ${name}.\nКак только её одобрят, сайт откроется сам, а я напишу вам здесь.`, false);
  }
}

async function pollBot() {
  if (!BOT_TOKEN) {
    console.warn('BOT_TOKEN не задан — вход через Telegram отключён. Добавьте переменную BOT_TOKEN в Railway.');
    return;
  }
  try {
    await tgCall('deleteWebhook', { drop_pending_updates: false });
    const me = await tgCall('getMe');
    console.log(`Telegram bot: @${me.username}`);
    if (me.username.toLowerCase() !== BOT_USERNAME.toLowerCase()) {
      console.warn(`Внимание: токен принадлежит @${me.username}, а BOT_USERNAME = ${BOT_USERNAME}`);
    }
  } catch (e) {
    console.error('Bot init failed:', e.message);
  }
  let offset = 0;
  for (;;) {
    try {
      const updates = await tgCall('getUpdates', { offset, timeout: 25, allowed_updates: ['message'] });
      for (const u of updates) {
        offset = u.update_id + 1;
        const m = u.message;
        if (!m?.text || m.chat?.type !== 'private') continue;
        const mt = m.text.match(/^\/start(?:@\w+)?(?:\s+(\S+))?/);
        if (mt) await onStart(m, mt[1]).catch((e) => console.error('onStart', e));
        else await say(m.chat.id, 'Этот бот нужен только для входа на сайт. Откройте сайт и нажмите «Войти через Telegram».', false);
      }
    } catch (e) {
      console.error('poll error:', e.message);
      await new Promise((r) => setTimeout(r, 4000));
    }
  }
}

// ---------------------------------------------------------------------------
// HTTP
// ---------------------------------------------------------------------------
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '25mb' }));

// простой лимит запросов на вход
const hits = new Map();
function limit(max, windowMs) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= max) return res.status(429).json({ error: 'too_many_requests' });
    arr.push(now);
    hits.set(key, arr);
    next();
  };
}
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

function auth(minRole = 'watcher') {
  return (req, res, next) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const s = token && db.sessions[token];
    const user = s && db.users.find((u) => u.id === s.userId);
    if (!user || user.status !== 'approved') return res.status(401).json({ error: 'unauthorized' });
    if (ROLE_LEVEL[user.roleKey] < ROLE_LEVEL[minRole]) return res.status(403).json({ error: 'forbidden' });
    req.user = user;
    req.token = token;
    next();
  };
}

// ----- вход -----
app.get('/api/auth/config', (_req, res) => {
  res.json({ botUsername: BOT_USERNAME, enabled: Boolean(BOT_TOKEN) });
});

app.post('/api/auth/start', limit(20, 10 * 60 * 1000), (req, res) => {
  if (!BOT_TOKEN) return res.status(503).json({ error: 'bot_disabled' });
  let nick = null;
  if (req.body?.nick) {
    nick = validNick(req.body.nick);
    if (!nick) return res.status(400).json({ error: 'bad_nick' });
    if (nickTaken(nick)) return res.status(409).json({ error: 'nick_taken' });
  }
  const token = crypto.randomBytes(18).toString('base64url');
  logins.set(token, { createdAt: Date.now(), nick, status: 'wait' });
  res.json({ token, link: `https://t.me/${BOT_USERNAME}?start=${token}` });
});

app.get('/api/auth/check', (req, res) => {
  const token = String(req.query.token || '');
  const a = logins.get(token);
  if (!a || Date.now() - a.createdAt > LOGIN_TTL) return res.json({ status: 'expired' });
  if (a.status === 'wait') return res.json({ status: 'wait' });
  if (a.status === 'need_nick') {
    return res.json({ status: 'need_nick', avatar: a.avatarPreview || null, firstName: a.tg?.first_name || '' });
  }
  const user = db.users.find((u) => u.id === a.userId);
  if (!user) return res.json({ status: 'expired' });
  if (user.status === 'pending') return res.json({ status: 'pending', user: publicUser(user) });
  if (user.status === 'rejected') {
    logins.delete(token);
    return res.json({ status: 'rejected', user: publicUser(user) });
  }
  logins.delete(token);
  res.json({ status: 'ok', session: openSession(user, req), user: publicUser(user) });
});

app.post('/api/auth/nick', limit(30, 10 * 60 * 1000), (req, res) => {
  const a = logins.get(String(req.body?.token || ''));
  if (!a || a.status !== 'need_nick' || !a.tg) return res.status(400).json({ error: 'bad_state' });
  const nick = validNick(req.body?.nick);
  if (!nick) return res.status(400).json({ error: 'bad_nick' });
  if (nickTaken(nick)) return res.status(409).json({ error: 'nick_taken' });
  if (db.users.some((u) => u.tgId === a.tg.id)) return res.status(409).json({ error: 'exists' });
  const user = createUser(a.tg, nick);
  if (a.gotAvatar) user.avatarAt = Date.now();
  saveDb();
  a.userId = user.id;
  a.status = 'done';
  if (user.status === 'pending') {
    say(a.tg.id, `Заявка с ником <b>${esc(nick)}</b> отправлена. Как только её одобрят, я напишу вам здесь.`, false);
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', auth(), (req, res) => res.json({ user: publicUser(req.user) }));

app.post('/api/auth/logout', auth(), (req, res) => {
  delete db.sessions[req.token];
  saveDb();
  res.json({ ok: true });
});

// ----- администрация -----
app.get('/api/users', auth(), (req, res) => {
  const canSeePending = ROLE_LEVEL[req.user.roleKey] >= 2;
  res.set('Cache-Control', 'no-store');
  res.json({
    users: db.users
      .filter((u) => u.status === 'approved' || (canSeePending && u.status === 'pending'))
      .map(publicUser)
  });
});

function targetOf(req, res) {
  const t = db.users.find((u) => u.id === req.params.id);
  if (!t) {
    res.status(404).json({ error: 'not_found' });
    return null;
  }
  if (ROLE_LEVEL[t.roleKey] > ROLE_LEVEL[req.user.roleKey]) {
    res.status(403).json({ error: 'forbidden' });
    return null;
  }
  // админов (главных и высших) между собой трогать нельзя — только владелец («Следящий за происходящим»)
  if (req.user.roleKey !== 'supreme' && t.roleKey !== 'watcher') {
    res.status(403).json({ error: 'owner_only' });
    return null;
  }
  return t;
}
const supremeCount = () => db.users.filter((u) => u.roleKey === 'supreme' && u.status === 'approved').length;

app.post('/api/users/:id/decision', auth('head'), (req, res) => {
  const t = targetOf(req, res);
  if (!t) return;
  const status = req.body?.status;
  const roleKey = ROLE_LEVEL[req.body?.roleKey] ? req.body.roleKey : 'watcher';
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'bad_status' });
  if (ROLE_LEVEL[roleKey] > ROLE_LEVEL[req.user.roleKey]) return res.status(403).json({ error: 'forbidden' });
  t.status = status;
  if (status === 'approved') t.roleKey = roleKey;
  saveDb();
  if (status === 'approved') say(t.tgId, `Доступ одобрен. Ваша роль: <b>${ROLE_NAME[t.roleKey]}</b>.`);
  else say(t.tgId, 'Заявка на доступ отклонена.', false);
  res.json({ user: publicUser(t) });
});

app.post('/api/users/:id/role', auth('head'), (req, res) => {
  const t = targetOf(req, res);
  if (!t) return;
  const roleKey = req.body?.roleKey;
  if (!ROLE_LEVEL[roleKey]) return res.status(400).json({ error: 'bad_role' });
  if (ROLE_LEVEL[roleKey] > ROLE_LEVEL[req.user.roleKey]) return res.status(403).json({ error: 'forbidden' });
  if (t.id === req.user.id) return res.status(400).json({ error: 'self' });
  if (t.roleKey === 'supreme' && roleKey !== 'supreme' && supremeCount() <= 1) {
    return res.status(400).json({ error: 'last_supreme' });
  }
  t.roleKey = roleKey;
  saveDb();
  res.json({ user: publicUser(t) });
});

app.delete('/api/users/:id', auth('head'), (req, res) => {
  const t = targetOf(req, res);
  if (!t) return;
  if (t.id === req.user.id) return res.status(400).json({ error: 'self' });
  if (t.roleKey === 'supreme' && t.status === 'approved' && supremeCount() <= 1) {
    return res.status(400).json({ error: 'last_supreme' });
  }
  db.users = db.users.filter((u) => u.id !== t.id);
  for (const [tok, s] of Object.entries(db.sessions)) if (s.userId === t.id) delete db.sessions[tok];
  saveDb();
  res.json({ ok: true });
});

// журнал входов: видят главные и выше, IP — только владелец
app.get('/api/logins', auth('head'), (req, res) => {
  const owner = req.user.roleKey === 'supreme';
  res.set('Cache-Control', 'no-store');
  res.json({
    logins: (db.loginLog || []).slice(0, 150).map((e) => ({
      id: e.id,
      nickname: e.nickname,
      at: e.at,
      device: e.device,
      ...(owner ? { ip: e.ip } : {})
    }))
  });
});

// ----- данные сайта -----
app.get('/api/state', auth(), (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(store);
});

app.put('/api/state', auth(), (req, res) => {
  const data = req.body?.data;
  if (!data || typeof data !== 'object' || !Array.isArray(data.helpers)) {
    return res.status(400).json({ error: 'bad data' });
  }
  store = { rev: store.rev + 1, updatedAt: Date.now(), data };
  try {
    persist();
    res.json({ rev: store.rev });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'write failed' });
  }
});

// Excel: вся информация (хелперы, выговоры, заметки, администрация, журнал) красивыми таблицами
app.get('/api/export.xlsx', auth('head'), (req, res) => {
  try {
    const tz = Number.parseInt(String(req.query.tz || '0'), 10);
    const buf = buildReport({
      data: store.data || {},
      users: db.users,
      tzOffsetMin: Number.isFinite(tz) ? Math.max(-840, Math.min(840, tz)) : 0
    });
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="helper-hub-${new Date().toISOString().slice(0, 10)}.xlsx"`,
      'Cache-Control': 'no-store'
    });
    res.send(buf);
  } catch (e) {
    console.error('xlsx failed', e);
    res.status(500).json({ error: 'export_failed' });
  }
});

app.get('/api/export', auth('head'), (_req, res) => {
  res.set('Content-Disposition', `attachment; filename="helper-hub-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(store.data || {});
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'not_found' }));
app.use('/avatars', express.static(AVATAR_DIR, { maxAge: '5m' }));
app.use(express.static(distPath, { maxAge: '1h' }));
app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));

app.listen(PORT, '0.0.0.0', () => console.log(`HELPER HUB on :${PORT}, data: ${DATA_DIR}`));
pollBot();
