import { orderSearchPattern, serialSearchPattern } from './order-rules';

describe('literal partial order search', () => {
  it('allows only 3 to 17 trimmed characters for serial matching', () => {
    for (const value of ['', ' ', 'A', 'AB', 'A'.repeat(18)])
      expect(serialSearchPattern(value)).toBeNull();
    for (const length of [3, 5, 10, 17])
      expect(serialSearchPattern(` ${'A'.repeat(length)} `)).toBe(`%${'A'.repeat(length)}%`);
    expect(orderSearchPattern(' A ')).toBe('%A%');
  });
  it('escapes SQL wildcards and escape characters literally', () => {
    expect(orderSearchPattern(' %_\\ ')).toBe('%\\%\\_\\\\%');
    expect(serialSearchPattern('%_\\')).toBe('%\\%\\_\\\\%');
    expect(serialSearchPattern("a'b")).toBe("%a'b%");
  });
});
