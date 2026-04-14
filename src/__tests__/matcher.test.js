const { match } = require('../matcher');

describe('match', () => {
  it('no patterns', () => expect(match('x', [])).toEqual({ matched: false }));
  it('null patterns', () => expect(match('x', null)).toEqual({ matched: false }));
  it('exact', () => expect(match(42, [{ exact: 42 }]).matched).toBe(true));
  it('exact miss', () => expect(match(42, [{ exact: 99 }]).matched).toBe(false));
  it('gt', () => expect(match(10, [{ gt: 5 }]).matched).toBe(true));
  it('gt miss', () => expect(match(3, [{ gt: 5 }]).matched).toBe(false));
  it('lt', () => expect(match(3, [{ lt: 5 }]).matched).toBe(true));
  it('range', () => expect(match(5, [{ range: [1, 10] }]).matched).toBe(true));
  it('range miss', () => expect(match(15, [{ range: [1, 10] }]).matched).toBe(false));
  it('regex', () => expect(match('hello', [{ regex: '^hel' }]).matched).toBe(true));
  it('includes', () => expect(match('hello world', [{ includes: 'world' }]).matched).toBe(true));
  it('startsWith', () => expect(match('hello', [{ startsWith: 'hel' }]).matched).toBe(true));
  it('endsWith', () => expect(match('hello', [{ endsWith: 'llo' }]).matched).toBe(true));
  it('type', () => expect(match('x', [{ type: 'string' }]).matched).toBe(true));
  it('fn', () => expect(match(42, [{ fn: v => v > 40 }]).matched).toBe(true));
  it('first match wins', () => {
    const r = match(5, [{ exact: 99 }, { gt: 3 }, { lt: 10 }]);
    expect(r.pattern).toBe('gt');
  });
});
