const { coerce, clamp, tag } = require('./shared');

function aggregate(items, method = 'sum') {
  if (!Array.isArray(items) || items.length === 0) return null;
  const nums = items.map(coerce);

  if (method === 'sum') return tag('sum', nums.reduce((a, b) => a + b, 0));
  if (method === 'avg') return tag('avg', nums.reduce((a, b) => a + b, 0) / nums.length);
  if (method === 'min') return tag('min', Math.min(...nums));
  if (method === 'max') return tag('max', Math.max(...nums));
  if (method === 'count') return tag('count', nums.length);
  if (method === 'median') {
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 0) {
      return tag('median', (sorted[mid - 1] + sorted[mid]) / 2);
    }
    return tag('median', sorted[mid]);
  }
  if (method === 'range') {
    return tag('range', Math.max(...nums) - Math.min(...nums));
  }
  if (method === 'clamp-sum') {
    const sum = nums.reduce((a, b) => a + b, 0);
    return tag('clamped', clamp(sum, 0, 1000));
  }
  return null;
}

module.exports = { aggregate };
