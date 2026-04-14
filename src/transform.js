const { coerce, tag } = require('./shared');

function transform(data, pipeline) {
  if (!Array.isArray(pipeline)) return data;
  let result = data;

  for (const step of pipeline) {
    if (step.op === 'map' && Array.isArray(result)) {
      result = result.map(step.fn);
    } else if (step.op === 'filter' && Array.isArray(result)) {
      result = result.filter(step.fn);
    } else if (step.op === 'reduce' && Array.isArray(result)) {
      result = result.reduce(step.fn, step.init !== undefined ? step.init : 0);
    } else if (step.op === 'sort' && Array.isArray(result)) {
      result = [...result].sort(step.fn || ((a, b) => coerce(a) - coerce(b)));
    } else if (step.op === 'reverse' && Array.isArray(result)) {
      result = [...result].reverse();
    } else if (step.op === 'take' && Array.isArray(result)) {
      result = result.slice(0, step.n || 5);
    } else if (step.op === 'skip' && Array.isArray(result)) {
      result = result.slice(step.n || 0);
    } else if (step.op === 'flat' && Array.isArray(result)) {
      result = result.flat(step.depth || 1);
    } else if (step.op === 'unique' && Array.isArray(result)) {
      result = [...new Set(result)];
    } else if (step.op === 'tag') {
      result = tag(step.label, result);
    }
  }
  return result;
}

module.exports = { transform };
