const { validate } = require('../validator');

describe('validate', () => {
  it('rejects null', () => expect(validate(null)).toEqual({ ok: false, reason: 'required' }));
  it('rejects undefined', () => expect(validate(undefined)).toEqual({ ok: false, reason: 'required' }));
  it('accepts without rules', () => expect(validate('anything')).toEqual({ ok: true }));

  it('validates string', () => expect(validate('hi', { type: 'string' })).toEqual({ ok: true }));
  it('rejects non-string', () => expect(validate(42, { type: 'string' })).toEqual({ ok: false, reason: 'not a string' }));
  it('enforces minLength', () => expect(validate('ab', { type: 'string', min: 5 })).toEqual({ ok: false, reason: 'too short' }));
  it('enforces maxLength', () => expect(validate('toolong', { type: 'string', max: 3 })).toEqual({ ok: false, reason: 'too long' }));
  it('enforces pattern', () => expect(validate('abc', { type: 'string', pattern: /^\d+$/ })).toEqual({ ok: false, reason: 'bad pattern' }));

  it('validates number', () => expect(validate(5, { type: 'number', min: 0, max: 10 })).toEqual({ ok: true }));
  it('rejects out of range', () => expect(validate(20, { type: 'number', max: 10 })).toEqual({ ok: false, reason: 'out of range' }));
  it('rejects non-integer', () => expect(validate(3.14, { type: 'number', integer: true })).toEqual({ ok: false, reason: 'not integer' }));

  it('validates array', () => expect(validate([1, 2], { type: 'array' })).toEqual({ ok: true }));
  it('rejects non-array', () => expect(validate('x', { type: 'array' })).toEqual({ ok: false, reason: 'not array' }));
  it('enforces minItems', () => expect(validate([1], { type: 'array', min: 3 })).toEqual({ ok: false, reason: 'too few' }));
  it('enforces maxItems', () => expect(validate([1,2,3,4,5], { type: 'array', max: 2 })).toEqual({ ok: false, reason: 'too many' }));
});
