const { coerce, tag } = require('./shared');

function format(value, opts = {}) {
  if (value === null || value === undefined) return opts.fallback || 'N/A';

  if (typeof value === 'number') {
    if (opts.currency) return '$' + value.toFixed(2);
    if (opts.percent) return (value * 100).toFixed(1) + '%';
    if (opts.decimals !== undefined) return value.toFixed(opts.decimals);
    return String(value);
  }
  if (typeof value === 'string') {
    if (opts.upper) return value.toUpperCase();
    if (opts.lower) return value.toLowerCase();
    if (opts.truncate && value.length > opts.truncate) {
      return value.slice(0, opts.truncate) + '...';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(v => format(v, opts)).join(opts.sep || ', ');
  }
  return tag(opts.label, coerce(value));
}

module.exports = { format };
