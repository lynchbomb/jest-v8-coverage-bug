const { coerce, clamp } = require('./shared');

function parse(input, schema = {}) {
  if (input === null || input === undefined) return { value: null, error: 'empty input' };
  if (typeof input !== 'string') return { value: null, error: 'expected string' };

  const trimmed = input.trim();
  if (trimmed === '') return { value: null, error: 'blank' };

  if (schema.type === 'int') {
    const n = parseInt(trimmed, 10);
    if (isNaN(n)) return { value: null, error: 'not an integer' };
    return { value: clamp(n, schema.min || -Infinity, schema.max || Infinity) };
  }
  if (schema.type === 'float') {
    const n = parseFloat(trimmed);
    if (isNaN(n)) return { value: null, error: 'not a number' };
    return { value: clamp(n, schema.min || -Infinity, schema.max || Infinity) };
  }
  if (schema.type === 'bool') {
    if (trimmed === 'true' || trimmed === '1' || trimmed === 'yes') return { value: true };
    if (trimmed === 'false' || trimmed === '0' || trimmed === 'no') return { value: false };
    return { value: null, error: 'not a boolean' };
  }
  if (schema.type === 'list') {
    const sep = schema.sep || ',';
    const items = trimmed.split(sep).map(s => s.trim()).filter(Boolean);
    return { value: items };
  }
  if (schema.type === 'json') {
    try {
      return { value: JSON.parse(trimmed) };
    } catch {
      return { value: null, error: 'invalid json' };
    }
  }
  return { value: coerce(trimmed) };
}

module.exports = { parse };
