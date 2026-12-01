// Генерация красивой Excel-книги (.xlsx) без внешних библиотек: минимальный ZIP (store) + OOXML.
import zlib from 'zlib';

// ---------------------------------------------------------------------------
// ZIP
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function zip(files) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const raw = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const data = zlib.deflateRawSync(raw);
    const crc = crc32(raw);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6); // utf-8 имена
    lh.writeUInt16LE(8, 8); // deflate
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    chunks.push(lh, nameBuf, data);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0, 12);
    ch.writeUInt16LE(0x21, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(data.length, 20);
    ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt32LE(offset, 42);
    central.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cd, end]);
}

// ---------------------------------------------------------------------------
// Стили
// ---------------------------------------------------------------------------
const FONT_NAME = 'Calibri';
const FONTS = [
  { sz: 11, color: 'FF18181B' }, // 0 обычный
  { sz: 11, color: 'FFFFFFFF', b: true }, // 1 шапка таблицы
  { sz: 20, color: 'FFFFFFFF', b: true }, // 2 заголовок листа
  { sz: 11, color: 'FF18181B', b: true }, // 3 жирный
  { sz: 10, color: 'FF71717A' }, // 4 серый
  { sz: 11, color: 'FF047857', b: true }, // 5 зелёный
  { sz: 11, color: 'FFB91C1C', b: true }, // 6 красный
  { sz: 11, color: 'FFB45309', b: true }, // 7 янтарный
  { sz: 18, color: 'FF18181B', b: true } // 8 крупная цифра
];
const FILLS = [
  null, // 0
  'gray125', // 1 (обязательный)
  'FF18181B', // 2 шапка
  'FFF4F4F5', // 3 зебра
  'FF0B0B0E', // 4 заголовок листа
  'FFD1FAE5', // 5 зелёный
  'FFFEE2E2', // 6 красный
  'FFFEF3C7', // 7 янтарный
  'FFE4E4E7' // 8 серый
];
const BORDER_COLOR = 'FFD4D4D8';

// имя -> {font, fill, h, v, wrap, num, border}
const STYLE_DEFS = {
  default: { font: 0 },
  title: { font: 2, fill: 4, h: 'left', v: 'center', indent: 1 },
  subtitle: { font: 4, h: 'left', v: 'center', indent: 1 },
  th: { font: 1, fill: 2, h: 'center', v: 'center', wrap: true, border: true },
  td: { font: 0, h: 'left', v: 'center', wrap: true, border: true },
  tdB: { font: 0, fill: 3, h: 'left', v: 'center', wrap: true, border: true },
  c: { font: 0, h: 'center', v: 'center', wrap: true, border: true },
  cB: { font: 0, fill: 3, h: 'center', v: 'center', wrap: true, border: true },
  bold: { font: 3, h: 'left', v: 'center', wrap: true, border: true },
  boldB: { font: 3, fill: 3, h: 'left', v: 'center', wrap: true, border: true },
  dt: { font: 0, h: 'center', v: 'center', border: true, num: 164 },
  dtB: { font: 0, fill: 3, h: 'center', v: 'center', border: true, num: 164 },
  d: { font: 0, h: 'center', v: 'center', border: true, num: 165 },
  dB: { font: 0, fill: 3, h: 'center', v: 'center', border: true, num: 165 },
  good: { font: 5, fill: 5, h: 'center', v: 'center', wrap: true, border: true },
  bad: { font: 6, fill: 6, h: 'center', v: 'center', wrap: true, border: true },
  warn: { font: 7, fill: 7, h: 'center', v: 'center', wrap: true, border: true },
  gray: { font: 3, fill: 8, h: 'center', v: 'center', wrap: true, border: true },
  kpiLabel: { font: 0, fill: 3, h: 'left', v: 'center', border: true, indent: 1 },
  kpiVal: { font: 8, h: 'center', v: 'center', border: true }
};
const STYLE_NAMES = Object.keys(STYLE_DEFS);
const sIndex = (name) => {
  const i = STYLE_NAMES.indexOf(name);
  return i < 0 ? 0 : i;
};

function stylesXml() {
  const fonts = FONTS.map(
    (f) =>
      `<font>${f.b ? '<b/>' : ''}<sz val="${f.sz}"/><color rgb="${f.color}"/><name val="${FONT_NAME}"/><family val="2"/></font>`
  ).join('');
  const fills = FILLS.map((f) =>
    f === null
      ? '<fill><patternFill patternType="none"/></fill>'
      : f === 'gray125'
        ? '<fill><patternFill patternType="gray125"/></fill>'
        : `<fill><patternFill patternType="solid"><fgColor rgb="${f}"/><bgColor indexed="64"/></patternFill></fill>`
  ).join('');
  const side = (n) => `<${n} style="thin"><color rgb="${BORDER_COLOR}"/></${n}>`;
  const borders =
    '<border><left/><right/><top/><bottom/><diagonal/></border>' +
    `<border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border>`;
  const xfs = STYLE_NAMES.map((n) => {
    const d = STYLE_DEFS[n];
    const align = `<alignment${d.h ? ` horizontal="${d.h}"` : ''}${d.v ? ` vertical="${d.v}"` : ''}${
      d.wrap ? ' wrapText="1"' : ''
    }${d.indent ? ` indent="${d.indent}"` : ''}/>`;
    return `<xf numFmtId="${d.num || 0}" fontId="${d.font || 0}" fillId="${d.fill || 0}" borderId="${
      d.border ? 1 : 0
    }" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${d.num ? ' applyNumberFormat="1"' : ''}>${align}</xf>`;
  }).join('');
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy\\ hh:mm"/><numFmt numFmtId="165" formatCode="dd\\.mm\\.yyyy"/></numFmts>' +
    `<fonts count="${FONTS.length}">${fonts}</fonts>` +
    `<fills count="${FILLS.length}">${fills}</fills>` +
    `<borders count="2">${borders}</borders>` +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${STYLE_NAMES.length}">${xfs}</cellXfs>` +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>'
  );
}

// ---------------------------------------------------------------------------
// Листы
// ---------------------------------------------------------------------------
const esc = (s) =>
  String(s)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const colName = (i) => {
  let n = i + 1;
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

// ячейка: {v, s} ; v — число | строка | null ; даты передаём числом (серийный номер Excel)
function cellXml(ref, c) {
  const s = sIndex(c.s || 'default');
  if (c.v === null || c.v === undefined || c.v === '') return `<c r="${ref}" s="${s}"/>`;
  if (typeof c.v === 'number' && Number.isFinite(c.v)) return `<c r="${ref}" s="${s}"><v>${c.v}</v></c>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(c.v)}</t></is></c>`;
}

/**
 * sheet = { name, title, subtitle, columns:[{w, h}], rows:[[cell,...]], headerRow }
 * Раскладка: 1 — заголовок (объединён), 2 — подзаголовок, 3 — пусто, 4 — шапка, 5+ — данные.
 */
function sheetXml(sh) {
  const cols = sh.columns;
  const lastCol = colName(cols.length - 1);
  const HEAD = 4;
  const rowsXml = [];
  rowsXml.push(
    `<row r="1" ht="38" customHeight="1">${cols
      .map((_, i) => cellXml(`${colName(i)}1`, { v: i === 0 ? sh.title : null, s: 'title' }))
      .join('')}</row>`
  );
  rowsXml.push(
    `<row r="2" ht="20" customHeight="1">${cols
      .map((_, i) => cellXml(`${colName(i)}2`, { v: i === 0 ? sh.subtitle : null, s: 'subtitle' }))
      .join('')}</row>`
  );
  rowsXml.push('<row r="3" ht="8" customHeight="1"/>');
  rowsXml.push(
    `<row r="${HEAD}" ht="32" customHeight="1">${cols
      .map((c, i) => cellXml(`${colName(i)}${HEAD}`, { v: c.h, s: 'th' }))
      .join('')}</row>`
  );
  sh.rows.forEach((row, ri) => {
    const r = HEAD + 1 + ri;
    const band = ri % 2 === 1;
    rowsXml.push(
      `<row r="${r}"${sh.rowHeight ? ` ht="${sh.rowHeight}" customHeight="1"` : ''}>${row
        .map((c, i) => {
          let s = c.s || 'td';
          if (band && ['td', 'c', 'dt', 'd', 'bold'].includes(s)) s += 'B';
          return cellXml(`${colName(i)}${r}`, { v: c.v, s });
        })
        .join('')}</row>`
    );
  });
  const lastRow = HEAD + Math.max(1, sh.rows.length);
  const colsXml = `<cols>${cols
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w}" customWidth="1"/>`)
    .join('')}</cols>`;
  const filter = sh.filter === false || sh.rows.length === 0 ? '' : `<autoFilter ref="A${HEAD}:${lastCol}${lastRow}"/>`;
  const view = `<sheetViews><sheetView showGridLines="0" workbookViewId="0"${sh.first ? ' tabSelected="1"' : ''}>${
    sh.freeze === false ? '' : `<pane ySplit="${HEAD}" topLeftCell="A${HEAD + 1}" activePane="bottomLeft" state="frozen"/>`
  }</sheetView></sheetViews>`;
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetPr><tabColor rgb="${sh.tab || 'FF18181B'}"/><pageSetUpPr fitToPage="1"/></sheetPr>` +
    view +
    '<sheetFormatPr defaultRowHeight="20"/>' +
    colsXml +
    `<sheetData>${rowsXml.join('')}</sheetData>` +
    filter +
    `<mergeCells count="2"><mergeCell ref="A1:${lastCol}1"/><mergeCell ref="A2:${lastCol}2"/></mergeCells>` +
    '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
    '<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>' +
    '</worksheet>'
  );
}

function buildXlsx(sheets) {
  sheets.forEach((s, i) => (s.first = i === 0));
  const files = [];
  files.push([
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets
        .map(
          (_, i) =>
            `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
        )
        .join('') +
      '</Types>'
  ]);
  files.push([
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>'
  ]);
  files.push([
    'xl/workbook.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<bookViews><workbookView activeTab="0"/></bookViews>' +
      `<sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>` +
      '</workbook>'
  ]);
  files.push([
    'xl/_rels/workbook.xml.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
        )
        .join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      '</Relationships>'
  ]);
  files.push(['xl/styles.xml', stylesXml()]);
  sheets.forEach((s, i) => files.push([`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]));
  return zip(files);
}

// ---------------------------------------------------------------------------
// Данные HELPER HUB -> листы
// ---------------------------------------------------------------------------
const DAY = 86400000;
const HOUR = 3600000;
const MIN = 60000;
const RANK_ORDER = { Администратор: 0, 'Мл. Адм': 1, Хелпер: 2 };
const ROLE_NAME = {
  supreme: 'Следящий за происходящим',
  head: 'Главный следящий за хелперами',
  watcher: 'Следящий за хелперами'
};
const NOTE_TAG = { praise: 'Похвала', warning: 'Замечание / Косяк', inactive: 'Неактив', info: 'Инфо' };

function durText(ms) {
  if (!ms || ms <= 0) return '—';
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / HOUR);
  const m = Math.floor((ms % HOUR) / MIN);
  const parts = [];
  if (d) parts.push(`${d} д`);
  if (h) parts.push(`${h} ч`);
  if (m && !d) parts.push(`${m} мин`);
  return parts.join(' ') || '< 1 мин';
}

function logCat(l) {
  const a = (l.action || '').toLowerCase();
  if (a.includes('выговор')) return 'Выговоры';
  if (a.includes('заметк')) return 'Заметки';
  if (/доступ|роль|заявк|одобр|отклон/.test(a)) return 'Доступ';
  return 'Состав';
}

export function buildReport({ data, users, tzOffsetMin = 0, now = Date.now() }) {
  const helpers = [...(data?.helpers || [])];
  const reprimands = data?.reprimands || [];
  const logs = data?.logs || [];
  const staff = (users || []).filter((u) => u.status === 'approved');

  // серийный номер Excel в местном времени пользователя
  const xl = (ts) => (ts ? (ts - tzOffsetMin * MIN) / DAY + 25569 : null);
  const whenText = new Date(now - tzOffsetMin * MIN).toISOString().replace('T', ' ').slice(0, 16);
  const sub = `Выгрузка от ${whenText.slice(8, 10)}.${whenText.slice(5, 7)}.${whenText.slice(0, 4)} ${whenText.slice(11)}`;

  const activeReps = reprimands.filter((r) => r.status === 'active');
  const repsOf = (h) =>
    activeReps.filter((r) => r.helperId === h.id || (r.helperNickname || '').toLowerCase() === h.nickname.toLowerCase());

  helpers.sort(
    (a, b) => (RANK_ORDER[a.rank] ?? 9) - (RANK_ORDER[b.rank] ?? 9) || (a.hiredAt || 0) - (b.hiredAt || 0)
  );

  const isMax = (r) => r === 'Администратор';
  const ready = helpers.filter((h) => !isMax(h.rank) && now - h.lastPromotedAt >= 7 * DAY);

  // ---- Сводка
  const kpi = [
    ['Хелперов в составе', helpers.length],
    ['Администраторов', helpers.filter((h) => h.rank === 'Администратор').length],
    ['Мл. Адм', helpers.filter((h) => h.rank === 'Мл. Адм').length],
    ['Хелперов (рядовых)', helpers.filter((h) => h.rank === 'Хелпер').length],
    ['Готовы к повышению', ready.length],
    ['Активных выговоров', activeReps.length],
    ['Выговоров с истёкшим сроком (надо снять)', activeReps.filter((r) => r.expiresAt && r.expiresAt <= now).length],
    ['Всего заметок', helpers.reduce((n, h) => n + (h.notes?.length || 0), 0)],
    ['Следящих на портале', staff.length],
    ['Записей в журнале', logs.length]
  ];
  const summary = {
    name: 'Сводка',
    title: 'HELPER HUB — сводка',
    subtitle: sub,
    tab: 'FFEF4444',
    freeze: false,
    filter: false,
    rowHeight: 30,
    columns: [
      { h: 'Показатель', w: 52 },
      { h: 'Значение', w: 16 }
    ],
    rows: kpi.map(([k, v]) => [
      { v: k, s: 'kpiLabel' },
      { v, s: 'kpiVal' }
    ])
  };

  // ---- Хелперы
  const helpersSheet = {
    name: 'Хелперы',
    title: 'Состав хелперов',
    subtitle: `${sub} · всего: ${helpers.length}`,
    tab: 'FF18181B',
    rowHeight: 26,
    columns: [
      { h: '№', w: 6 },
      { h: 'Ник', w: 22 },
      { h: 'Должность', w: 18 },
      { h: 'Постановлен', w: 14 },
      { h: 'Дней в составе', w: 12 },
      { h: 'Последнее повышение', w: 20 },
      { h: 'Дней с повышения', w: 12 },
      { h: 'Повышение', w: 26 },
      { h: 'Активных выговоров', w: 13 },
      { h: 'Заметок', w: 10 },
      { h: 'Последняя заметка', w: 50 }
    ],
    rows: helpers.map((h, i) => {
      const since = Math.max(0, now - h.lastPromotedAt);
      const reps = repsOf(h).length;
      const note = h.notes?.[0];
      let promo;
      if (isMax(h.rank)) promo = { v: 'Максимальная должность', s: 'gray' };
      else if (since >= 7 * DAY) promo = { v: 'Пора повышать', s: 'good' };
      else promo = { v: `Через ${durText(7 * DAY - since)}`, s: 'c' };
      return [
        { v: i + 1, s: 'c' },
        { v: h.nickname, s: 'bold' },
        { v: h.rank, s: 'c' },
        { v: xl(h.hiredAt), s: 'd' },
        { v: Math.floor(Math.max(0, now - h.hiredAt) / DAY), s: 'c' },
        { v: xl(h.lastPromotedAt), s: 'd' },
        { v: Math.floor(since / DAY), s: 'c' },
        promo,
        { v: reps, s: reps > 0 ? 'bad' : 'c' },
        { v: h.notes?.length || 0, s: 'c' },
        { v: note ? `[${NOTE_TAG[note.tag] || 'Инфо'}] ${note.text}` : '', s: 'td' }
      ];
    })
  };

  // ---- Выговоры
  const repSorted = [...reprimands].sort((a, b) => (b.issuedAt || 0) - (a.issuedAt || 0));
  const repStatus = (r) => {
    if (r.status === 'removed') return { v: 'Снят', s: 'gray' };
    if (!r.expiresAt) return { v: 'Бессрочный', s: 'warn' };
    if (r.expiresAt <= now) return { v: 'Срок истёк — снять', s: 'bad' };
    return { v: 'Активен', s: 'warn' };
  };
  const repsSheet = {
    name: 'Выговоры',
    title: 'Выговоры',
    subtitle: `${sub} · всего: ${reprimands.length}, активных: ${activeReps.length}`,
    tab: 'FFEF4444',
    columns: [
      { h: '№', w: 6 },
      { h: 'Хелпер', w: 22 },
      { h: 'Тип', w: 12 },
      { h: 'Причина', w: 46 },
      { h: 'Выдан', w: 18 },
      { h: 'Кем выдан', w: 22 },
      { h: 'Срок', w: 14 },
      { h: 'Истекает', w: 18 },
      { h: 'Осталось', w: 14 },
      { h: 'Статус', w: 20 },
      { h: 'Снят', w: 18 }
    ],
    rows: repSorted.map((r, i) => {
      const left = r.status === 'active' && r.expiresAt ? r.expiresAt - now : null;
      return [
        { v: i + 1, s: 'c' },
        { v: r.helperNickname, s: 'bold' },
        { v: r.type, s: 'c' },
        { v: r.reason || '', s: 'td' },
        { v: xl(r.issuedAt), s: 'dt' },
        { v: r.issuedBy || '', s: 'td' },
        { v: r.expiresAt ? durText(r.durationMs || r.expiresAt - r.issuedAt) : 'без таймера', s: 'c' },
        { v: xl(r.expiresAt), s: 'dt' },
        { v: left === null ? '—' : left <= 0 ? 'истёк' : durText(left), s: 'c' },
        repStatus(r),
        { v: xl(r.removedAt), s: 'dt' }
      ];
    })
  };

  // ---- Заметки
  const noteRows = helpers
    .flatMap((h) => (h.notes || []).map((n) => ({ ...n, nick: h.nickname })))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const notesSheet = {
    name: 'Заметки',
    title: 'Заметки о составе',
    subtitle: `${sub} · всего: ${noteRows.length}`,
    tab: 'FFF59E0B',
    columns: [
      { h: '№', w: 6 },
      { h: 'Хелпер', w: 22 },
      { h: 'Тип', w: 20 },
      { h: 'Заметка', w: 70 },
      { h: 'Автор', w: 22 },
      { h: 'Дата', w: 18 }
    ],
    rows: noteRows.map((n, i) => {
      const style = n.tag === 'praise' ? 'good' : n.tag === 'warning' ? 'bad' : n.tag === 'inactive' ? 'warn' : 'c';
      return [
        { v: i + 1, s: 'c' },
        { v: n.nick, s: 'bold' },
        { v: NOTE_TAG[n.tag] || 'Инфо', s: style },
        { v: n.text, s: 'td' },
        { v: n.author || '', s: 'td' },
        { v: xl(n.createdAt), s: 'dt' }
      ];
    })
  };

  // ---- Администрация портала
  const roleOrder = { supreme: 0, head: 1, watcher: 2 };
  const staffSorted = [...staff].sort((a, b) => (roleOrder[a.roleKey] ?? 9) - (roleOrder[b.roleKey] ?? 9));
  const staffSheet = {
    name: 'Администрация',
    title: 'Администрация портала',
    subtitle: `${sub} · всего: ${staff.length}`,
    tab: 'FF10B981',
    rowHeight: 26,
    columns: [
      { h: '№', w: 6 },
      { h: 'Ник', w: 22 },
      { h: 'Роль', w: 34 },
      { h: 'Telegram', w: 22 },
      { h: 'В портале с', w: 18 },
      { h: 'Последний вход', w: 18 }
    ],
    rows: staffSorted.map((u, i) => [
      { v: i + 1, s: 'c' },
      { v: u.nickname, s: 'bold' },
      { v: ROLE_NAME[u.roleKey] || u.roleKey, s: u.roleKey === 'supreme' ? 'bad' : u.roleKey === 'head' ? 'warn' : 'c' },
      { v: u.username ? `@${u.username}` : '—', s: 'td' },
      { v: xl(u.createdAt), s: 'dt' },
      { v: xl(u.lastLoginAt), s: 'dt' }
    ])
  };

  // ---- Журнал
  const logRows = logs.slice(0, 2000);
  const logSheet = {
    name: 'Журнал',
    title: 'Журнал действий',
    subtitle: `${sub} · записей: ${logRows.length}`,
    tab: 'FF71717A',
    columns: [
      { h: '№', w: 7 },
      { h: 'Время', w: 18 },
      { h: 'Кто', w: 22 },
      { h: 'Действие', w: 56 },
      { h: 'Объект', w: 26 },
      { h: 'Раздел', w: 14 }
    ],
    rows: logRows.map((l, i) => [
      { v: i + 1, s: 'c' },
      { v: xl(l.timestamp), s: 'dt' },
      { v: l.actor || '', s: 'bold' },
      { v: l.action || '', s: 'td' },
      { v: l.target || '', s: 'td' },
      { v: logCat(l), s: 'c' }
    ])
  };

  return buildXlsx([summary, helpersSheet, repsSheet, notesSheet, staffSheet, logSheet]);
}
