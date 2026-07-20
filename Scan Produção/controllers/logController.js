const { readSystemLogs, formatLogForConsole } = require('../utils/systemLog');

const listarLogsSistema = (req, res) => {
  try {
    const { limit = 100, event, level, documento_id, pretty } = req.query;
    const logs = readSystemLogs(parseInt(limit, 10) || 100);
    let filtered = logs;
    if (event) filtered = filtered.filter(l => l.event === event);
    if (level) filtered = filtered.filter(l => l.level === level);
    if (documento_id) filtered = filtered.filter(l => String(l.documento_id) === String(documento_id));

    if (String(pretty) === 'true') {
      // add a console-friendly string to each log entry
      const withPretty = filtered.map(l => Object.assign({}, l, { _pretty: formatLogForConsole(l) }));
      return res.json({ logs: withPretty });
    }

    if (String(req.query.plain) === 'true') {
      // Return plain text with one formatted line per log (console style)
      const lines = filtered.map(l => formatLogForConsole(l));
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return res.send(lines.join('\n'));
    }

    res.json({ logs: filtered });
  } catch (e) {
    res.status(500).json({ erro: 'Falha ao ler logs', detalhes: e && e.message });
  }
};

module.exports = { listarLogsSistema };
