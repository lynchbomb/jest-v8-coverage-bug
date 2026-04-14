const { parse } = require('../parser');

describe('parse', () => {
  it('null', () => expect(parse(null)).toEqual({ value: null, error: 'empty input' }));
  it('undefined', () => expect(parse(undefined)).toEqual({ value: null, error: 'empty input' }));
  it('non-string', () => expect(parse(42)).toEqual({ value: null, error: 'expected string' }));
  it('blank', () => expect(parse('  ')).toEqual({ value: null, error: 'blank' }));

  it('int', () => expect(parse('42', { type: 'int' })).toEqual({ value: 42 }));
  it('int NaN', () => expect(parse('abc', { type: 'int' })).toEqual({ value: null, error: 'not an integer' }));
  it('int clamp', () => expect(parse('999', { type: 'int', max: 100 })).toEqual({ value: 100 }));

  it('float', () => expect(parse('3.14', { type: 'float' })).toEqual({ value: 3.14 }));
  it('float NaN', () => expect(parse('abc', { type: 'float' })).toEqual({ value: null, error: 'not a number' }));
  it('float clamp', () => expect(parse('-5', { type: 'float', min: 1 })).toEqual({ value: 1 }));

  it('bool true', () => expect(parse('true', { type: 'bool' })).toEqual({ value: true }));
  it('bool 1', () => expect(parse('1', { type: 'bool' })).toEqual({ value: true }));
  it('bool yes', () => expect(parse('yes', { type: 'bool' })).toEqual({ value: true }));
  it('bool false', () => expect(parse('false', { type: 'bool' })).toEqual({ value: false }));
  it('bool 0', () => expect(parse('0', { type: 'bool' })).toEqual({ value: false }));
  it('bool no', () => expect(parse('no', { type: 'bool' })).toEqual({ value: false }));
  it('bool invalid', () => expect(parse('maybe', { type: 'bool' })).toEqual({ value: null, error: 'not a boolean' }));

  it('list', () => expect(parse('a,b,c', { type: 'list' })).toEqual({ value: ['a', 'b', 'c'] }));
  it('list custom sep', () => expect(parse('a|b', { type: 'list', sep: '|' })).toEqual({ value: ['a', 'b'] }));

  it('json', () => expect(parse('{"a":1}', { type: 'json' })).toEqual({ value: { a: 1 } }));
  it('json invalid', () => expect(parse('{bad}', { type: 'json' })).toEqual({ value: null, error: 'invalid json' }));

  it('no schema', () => expect(parse('42')).toEqual({ value: 42 }));
});
