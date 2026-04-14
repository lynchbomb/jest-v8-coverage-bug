const { coerce, tag } = require('./shared');

function match(value, patterns) {
  if (!Array.isArray(patterns) || patterns.length === 0) return { matched: false };

  for (const p of patterns) {
    if (p.exact !== undefined && value === p.exact) {
      return { matched: true, pattern: 'exact', result: tag('match', value) };
    }
    if (p.gt !== undefined && coerce(value) > p.gt) {
      return { matched: true, pattern: 'gt', result: tag('match', value) };
    }
    if (p.lt !== undefined && coerce(value) < p.lt) {
      return { matched: true, pattern: 'lt', result: tag('match', value) };
    }
    if (p.range && coerce(value) >= p.range[0] && coerce(value) <= p.range[1]) {
      return { matched: true, pattern: 'range', result: tag('match', value) };
    }
    if (p.regex && typeof value === 'string' && new RegExp(p.regex).test(value)) {
      return { matched: true, pattern: 'regex', result: tag('match', value) };
    }
    if (p.includes && typeof value === 'string' && value.includes(p.includes)) {
      return { matched: true, pattern: 'includes', result: tag('match', value) };
    }
    if (p.startsWith && typeof value === 'string' && value.startsWith(p.startsWith)) {
      return { matched: true, pattern: 'startsWith', result: tag('match', value) };
    }
    if (p.endsWith && typeof value === 'string' && value.endsWith(p.endsWith)) {
      return { matched: true, pattern: 'endsWith', result: tag('match', value) };
    }
    if (p.type && typeof value === p.type) {
      return { matched: true, pattern: 'type', result: tag('match', value) };
    }
    if (p.fn && p.fn(value)) {
      return { matched: true, pattern: 'fn', result: tag('match', value) };
    }
  }
  return { matched: false };
}

module.exports = { match };
