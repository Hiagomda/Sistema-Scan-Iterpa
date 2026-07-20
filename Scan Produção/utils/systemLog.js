const fs = require('fs');
const path = require('path');
const util = require('util');

const LOG_FILE = path.join(__dirname, '..', 'logs', 'system.log');

if (!fs.existsSync(path.dirname(LOG_FILE))) {
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
}

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m'
};

function _colorForLevel(level) {
  switch ((level || '').toLowerCase()) {
    case 'error': return COLORS.red;
    case 'warn': return COLORS.yellow;
    case 'info': return COLORS.blue;
    case 'debug': return COLORS.gray;
    default: return COLORS.cyan;
  }
}

function formatLogForConsole(entry) {
  const ts = entry.timestamp || new Date().toISOString();
  const level = (entry.level || 'info').toUpperCase();
  const clr = _colorForLevel(entry.level);
  const event = entry.event || 'event';
  const msg = entry.message || '';

  const meta = Object.assign({}, entry);
  delete meta.timestamp; delete meta.level; delete meta.event; delete meta.message;

  const metaParts = [];
  if (meta.user) metaParts.push(`user=${meta.user}`);
  if (meta.documento_id) metaParts.push(`documento_id=${meta.documento_id}`);
  if (meta.documento_nome) metaParts.push(`documento_nome=${meta.documento_nome}`);
  if (meta.documento_protocolo || (meta.detalhes && meta.detalhes.protocolo)) metaParts.push(`protocolo=${meta.documento_protocolo || (meta.detalhes && meta.detalhes.protocolo)}`);

  const other = Object.assign({}, meta);
  delete other.user; delete other.documento_id; delete other.documento_nome; delete other.documento_protocolo;

  const otherStr = Object.keys(other).length ? util.inspect(other, { depth: 2, colors: false }) : '';

  const formatted = `${COLORS.gray}[${ts}]${COLORS.reset} ${clr}[${level}]${COLORS.reset} ${COLORS.cyan}${event}${COLORS.reset} - ${msg}${metaParts.length ? ' (' + metaParts.join(' ') + ')' : ''}${otherStr ? ' ' + otherStr : ''}`;
  return formatted;
}

function appendSystemLog(entry) {
  try {
    const payload = Object.assign({ timestamp: new Date().toISOString() }, entry || {});
    // Append to JSONL file
    fs.appendFileSync(LOG_FILE, JSON.stringify(payload) + '\n', 'utf8');
    // Also print a formatted, readable version to the console
    try {
      console.log(formatLogForConsole(payload));
    } catch (e) {
      // fallback to plain log
      console.log(`[${payload.timestamp}] [${payload.level || 'info'}] ${payload.event || 'event'} - ${payload.message || ''}`);
    }
  } catch (e) {
    console.error('Failed to append system log:', e && e.message);
  }
}

function readSystemLogs(limit = 100) {
  try {
    if (!fs.existsSync(LOG_FILE)) return [];
    const lines = fs.readFileSync(LOG_FILE, 'utf8').trim().split('\n').filter(Boolean);
    const selected = lines.slice(-limit);
    return selected.map(l => {
      try { return JSON.parse(l); } catch (e) { return { _raw: l }; }
    }).reverse();
  } catch (e) {
    console.error('Failed to read system logs:', e && e.message);
    return [];
  }
}

module.exports = { appendSystemLog, readSystemLogs, LOG_FILE, formatLogForConsole };
