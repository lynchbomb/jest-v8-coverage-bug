const { aggregate } = require('../aggregator');

describe('aggregate', () => {
  it('empty array', () => expect(aggregate([])).toBeNull());
  it('null', () => expect(aggregate(null)).toBeNull());
  it('sum', () => expect(aggregate([1, 2, 3], 'sum')).toBe('sum: 6.00'));
  it('avg', () => expect(aggregate([2, 4, 6], 'avg')).toBe('avg: 4.00'));
  it('min', () => expect(aggregate([3, 1, 2], 'min')).toBe('min: 1.00'));
  it('max', () => expect(aggregate([3, 1, 2], 'max')).toBe('max: 3.00'));
  it('count', () => expect(aggregate([1, 2, 3], 'count')).toBe('count: 3.00'));
  it('median odd', () => expect(aggregate([1, 3, 5], 'median')).toBe('median: 3.00'));
  it('median even', () => expect(aggregate([1, 2, 3, 4], 'median')).toBe('median: 2.50'));
  it('range', () => expect(aggregate([1, 5, 3], 'range')).toBe('range: 4.00'));
  it('clamp-sum', () => expect(aggregate([100, 200, 300], 'clamp-sum')).toBe('clamped: 600.00'));
  it('clamp-sum caps at 1000', () => expect(aggregate([500, 500, 500], 'clamp-sum')).toBe('clamped: 1000.00'));
  it('unknown method', () => expect(aggregate([1], 'mystery')).toBeNull());
  it('coerces strings', () => expect(aggregate(['1', '2', '3'], 'sum')).toBe('sum: 6.00'));
});
