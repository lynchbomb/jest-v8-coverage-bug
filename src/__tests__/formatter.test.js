const { format } = require('../formatter');

describe('format', () => {
  it('null -> N/A', () => expect(format(null)).toBe('N/A'));
  it('null with fallback', () => expect(format(null, { fallback: '-' })).toBe('-'));
  it('undefined -> N/A', () => expect(format(undefined)).toBe('N/A'));
  it('number', () => expect(format(42)).toBe('42'));
  it('currency', () => expect(format(9.99, { currency: true })).toBe('$9.99'));
  it('percent', () => expect(format(0.85, { percent: true })).toBe('85.0%'));
  it('decimals', () => expect(format(3.14159, { decimals: 2 })).toBe('3.14'));
  it('string', () => expect(format('hello')).toBe('hello'));
  it('upper', () => expect(format('hello', { upper: true })).toBe('HELLO'));
  it('lower', () => expect(format('HELLO', { lower: true })).toBe('hello'));
  it('truncate', () => expect(format('hello world', { truncate: 5 })).toBe('hello...'));
  it('array', () => expect(format([1, 2, 3])).toBe('1, 2, 3'));
  it('array with sep', () => expect(format([1, 2], { sep: '|' })).toBe('1|2'));
  it('object', () => expect(format({a: 1}, { label: 'obj' })).toContain('obj'));
});
