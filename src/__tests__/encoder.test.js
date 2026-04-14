const { encode, decode } = require('../encoder');

describe('encode', () => {
  it('null', () => expect(encode(null)).toBe(''));
  it('undefined', () => expect(encode(undefined)).toBe(''));
  it('identity', () => expect(encode('hello')).toBe('hello'));
  it('base64', () => expect(encode('hello', 'base64')).toBe('aGVsbG8='));
  it('hex', () => expect(encode('AB', 'hex')).toBe('4142'));
  it('uri', () => expect(encode('a b&c', 'uri')).toBe('a%20b%26c'));
  it('json', () => expect(encode({ a: 1 }, 'json')).toBe('{"a":1}'));
  it('csv array', () => expect(encode([1, 2, 3], 'csv')).toBe('1,2,3'));
  it('csv scalar', () => expect(encode('x', 'csv')).toBe('x'));
  it('number', () => expect(encode('42', 'number')).toBe('42'));
  it('boolean truthy', () => expect(encode(1, 'boolean')).toBe('true'));
  it('boolean falsy', () => expect(encode(0, 'boolean')).toBe('false'));
  it('unknown encoding', () => expect(encode('x', 'rot13')).toBe('x'));
});

describe('decode', () => {
  it('empty', () => expect(decode('')).toBe(''));
  it('null', () => expect(decode(null)).toBe(''));
  it('base64', () => expect(decode('aGVsbG8=', 'base64')).toBe('hello'));
  it('hex', () => expect(decode('4142', 'hex')).toBe('AB'));
  it('uri', () => expect(decode('a%20b', 'uri')).toBe('a b'));
  it('json', () => expect(decode('{"a":1}', 'json')).toEqual({ a: 1 }));
  it('json invalid', () => expect(decode('{bad}', 'json')).toBeNull());
  it('identity', () => expect(decode('x', 'identity')).toBe('x'));
});
