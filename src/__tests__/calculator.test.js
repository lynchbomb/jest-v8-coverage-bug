const { calculate } = require('../calculator');

describe('calculate', () => {
  it('adds', () => expect(calculate('add', 2, 3)).toBe('result: 5.00'));
  it('subtracts', () => expect(calculate('sub', 10, 4)).toBe('result: 6.00'));
  it('multiplies', () => expect(calculate('mul', 3, 7)).toBe('result: 21.00'));
  it('divides', () => expect(calculate('div', 10, 2)).toBe('result: 5.00'));
  it('throws div/0', () => expect(() => calculate('div', 1, 0)).toThrow('div/0'));
  it('power', () => expect(calculate('pow', 2, 8)).toBe('result: 256.00'));
  it('modulo', () => expect(calculate('mod', 10, 3)).toBe('result: 1.00'));
  it('throws mod/0', () => expect(() => calculate('mod', 1, 0)).toThrow('mod/0'));
  it('throws unknown', () => expect(() => calculate('sqrt', 4, 0)).toThrow('unknown'));
  it('coerces string args', () => expect(calculate('add', '5', '3')).toBe('result: 8.00'));
});
