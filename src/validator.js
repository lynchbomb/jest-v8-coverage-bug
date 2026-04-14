const { coerce, clamp } = require('./shared');

function validate(value, rules) {
  if (value === null || value === undefined) return { ok: false, reason: 'required' };
  if (!rules) return { ok: true };

  if (rules.type === 'string') {
    if (typeof value !== 'string') return { ok: false, reason: 'not a string' };
    if (rules.min && value.length < rules.min) return { ok: false, reason: 'too short' };
    if (rules.max && value.length > rules.max) return { ok: false, reason: 'too long' };
    if (rules.pattern && !rules.pattern.test(value)) return { ok: false, reason: 'bad pattern' };
    return { ok: true };
  }
  if (rules.type === 'number') {
    const n = coerce(value);
    const clamped = clamp(n, rules.min || -Infinity, rules.max || Infinity);
    if (clamped !== n) return { ok: false, reason: 'out of range' };
    if (rules.integer && !Number.isInteger(n)) return { ok: false, reason: 'not integer' };
    return { ok: true };
  }
  if (rules.type === 'array') {
    if (!Array.isArray(value)) return { ok: false, reason: 'not array' };
    if (rules.min && value.length < rules.min) return { ok: false, reason: 'too few' };
    if (rules.max && value.length > rules.max) return { ok: false, reason: 'too many' };
    return { ok: true };
  }
  return { ok: true };
}

module.exports = { validate };
