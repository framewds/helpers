import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const distPath = path.join(__dirname, 'dist');

// Папка с данными ВНЕ кода. На Railway подключите Volume с Mount Path = /data
// (или задайте DATA_DIR). Тогда база переживает любые деплои.
const DATA_DIR =
  process.env.DATA_DIR || (fs.existsSync('/data') ? '/data' : path.join(__dirname, 'data'));
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
fs.mkdirSync(BACKUP_DIR, { recursive: true });

let store = { rev: 0, updatedAt: 0, data: null };
try {
  store = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
} catch {
  /* первый запуск */
}

function persist() {
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(store));
  fs.renameSync(tmp, STATE_FILE); // атомарная запись, файл не побьётся при падении
  // ежедневная копия, храним последние 14
  const day = new Date().toISOString().slice(0, 10);
  const bak = path.join(BACKUP_DIR, `state-${day}.json`);
  fs.writeFileSync(bak, JSON.stringify(store));
  const files = fs.readdirSync(BACKUP_DIR).sort();
  files.slice(0, Math.max(0, files.length - 14)).forEach((f) => fs.unlinkSync(path.join(BACKUP_DIR, f)));
}

app.disable('x-powered-by');
app.use(express.json({ limit: '25mb' }));

app.get('/api/state', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(store);
});

app.put('/api/state', (req, res) => {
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

app.get('/api/export', (_req, res) => {
  res.set('Content-Disposition', `attachment; filename="helper-hub-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(store.data || {});
});

app.use(express.static(distPath, { maxAge: '1h' }));
app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));

app.listen(PORT, '0.0.0.0', () => console.log(`HELPER HUB on :${PORT}, data: ${DATA_DIR}`));
