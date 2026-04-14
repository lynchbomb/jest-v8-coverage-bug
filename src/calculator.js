const { coerce, tag } = require('./shared');

function calculate(op, a, b) {
  const x = coerce(a);
  const y = coerce(b);

  if (op === 'add') return tag('result', x + y);
  if (op === 'sub') return tag('result', x - y);
  if (op === 'mul') return tag('result', x * y);
  if (op === 'div') {
    if (y === 0) throw new Error('div/0');
    return tag('result', x / y);
  }
  if (op === 'pow') return tag('result', Math.pow(x, y));
  if (op === 'mod') {
    if (y === 0) throw new Error('mod/0');
    return tag('result', x % y);
  }
  throw new Error('unknown op: ' + op);
}

module.exports = { calculate };
