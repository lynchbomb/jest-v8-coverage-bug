const { coerce, clamp } = require('./shared');

function encode(value, encoding = 'identity') {
  if (value === null || value === undefined) return '';

  if (encoding === 'identity') return String(value);
  if (encoding === 'base64') return Buffer.from(String(value)).toString('base64');
  if (encoding === 'hex') {
    return Buffer.from(String(value)).toString('hex');
  }
  if (encoding === 'uri') return encodeURIComponent(String(value));
  if (encoding === 'json') return JSON.stringify(value);
  if (encoding === 'csv') {
    if (Array.isArray(value)) return value.map(v => encode(v, 'identity')).join(',');
    return String(value);
  }
  if (encoding === 'number') {
    const n = coerce(value);
    return String(clamp(n, -1e15, 1e15));
  }
  if (encoding === 'boolean') {
    return coerce(value) ? 'true' : 'false';
  }
  return String(value);
}

function decode(value, encoding = 'identity') {
  if (!value) return '';
  if (encoding === 'base64') return Buffer.from(value, 'base64').toString('utf-8');
  if (encoding === 'hex') return Buffer.from(value, 'hex').toString('utf-8');
  if (encoding === 'uri') return decodeURIComponent(value);
  if (encoding === 'json') {
    try { return JSON.parse(value); } catch { return null; }
  }
  return value;
}

module.exports = { encode, decode };
