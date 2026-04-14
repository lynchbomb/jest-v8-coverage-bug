/**
 * Shared utility imported by ALL other modules.
 * This is the key stress point -- V8 profiler stops/restarts between test suites
 * in --runInBand mode, and this module stays in the require cache.
 */
function coerce(value) {
  if (value === null) return 0;
  if (value === undefined) return 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'string') {
    const n = Number(value);
    return isNaN(n) ? 0 : n;
  }
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'object') return Object.keys(value).length;
  return Number(value);
}

function clamp(value, min, max) {
  if (typeof value !== 'number') return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function tag(label, value) {
  if (!label) return String(value);
  if (value === null || value === undefined) return `${label}: N/A`;
  if (typeof value === 'number') return `${label}: ${value.toFixed(2)}`;
  if (typeof value === 'string') return `${label}: "${value}"`;
  return `${label}: ${JSON.stringify(value)}`;
}

module.exports = { coerce, clamp, tag };
