const { transform } = require('../transform');

describe('transform', () => {
  it('no pipeline', () => expect(transform([1, 2, 3], null)).toEqual([1, 2, 3]));
  it('empty pipeline', () => expect(transform([1, 2, 3], [])).toEqual([1, 2, 3]));
  it('map', () => expect(transform([1, 2, 3], [{ op: 'map', fn: x => x * 2 }])).toEqual([2, 4, 6]));
  it('filter', () => expect(transform([1, 2, 3, 4], [{ op: 'filter', fn: x => x > 2 }])).toEqual([3, 4]));
  it('reduce', () => expect(transform([1, 2, 3], [{ op: 'reduce', fn: (a, b) => a + b, init: 0 }])).toBe(6));
  it('sort', () => expect(transform([3, 1, 2], [{ op: 'sort' }])).toEqual([1, 2, 3]));
  it('reverse', () => expect(transform([1, 2, 3], [{ op: 'reverse' }])).toEqual([3, 2, 1]));
  it('take', () => expect(transform([1, 2, 3, 4, 5], [{ op: 'take', n: 3 }])).toEqual([1, 2, 3]));
  it('skip', () => expect(transform([1, 2, 3, 4], [{ op: 'skip', n: 2 }])).toEqual([3, 4]));
  it('flat', () => expect(transform([[1, 2], [3]], [{ op: 'flat' }])).toEqual([1, 2, 3]));
  it('unique', () => expect(transform([1, 2, 2, 3, 3], [{ op: 'unique' }])).toEqual([1, 2, 3]));
  it('tag', () => expect(transform(42, [{ op: 'tag', label: 'val' }])).toBe('val: 42.00'));
  it('chain', () => {
    const result = transform([5, 3, 1, 4, 2], [
      { op: 'sort' },
      { op: 'take', n: 3 },
      { op: 'reverse' },
    ]);
    expect(result).toEqual([3, 2, 1]);
  });
});
