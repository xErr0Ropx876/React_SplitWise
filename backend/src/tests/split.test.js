const { calculateSplits } = require('../services/split.service');

describe('Smart Expense Splitting Engine (split.service)', () => {
  const users = [
    { userId: 'u1' },
    { userId: 'u2' },
    { userId: 'u3' },
    { userId: 'u4' },
  ];

  describe('Equal Split', () => {
    test('divides ₹1,200 (120000p) equally among 4 participants', () => {
      const result = calculateSplits({
        totalAmountPaise: 120000,
        splitType: 'equal',
        participants: users,
      });

      expect(result).toHaveLength(4);
      expect(result.every((p) => p.shareAmountPaise === 30000)).toBe(true);
    });

    test('handles remainder paise accurately: ₹100 (10000p) among 3 people -> 3334, 3333, 3333', () => {
      const result = calculateSplits({
        totalAmountPaise: 10000,
        splitType: 'equal',
        participants: users.slice(0, 3),
      });

      expect(result.map((p) => p.shareAmountPaise)).toEqual([3334, 3333, 3333]);
      const sum = result.reduce((acc, p) => acc + p.shareAmountPaise, 0);
      expect(sum).toBe(10000);
    });

    test('handles 1 paise among 3 people -> 1, 0, 0', () => {
      const result = calculateSplits({
        totalAmountPaise: 1,
        splitType: 'equal',
        participants: users.slice(0, 3),
      });

      expect(result.map((p) => p.shareAmountPaise)).toEqual([1, 0, 0]);
    });
  });

  describe('Exact Amount Split', () => {
    test('accepts exact shares summing to total', () => {
      const result = calculateSplits({
        totalAmountPaise: 100000,
        splitType: 'exact',
        participants: [
          { userId: 'u1', shareAmountPaise: 40000 },
          { userId: 'u2', shareAmountPaise: 30000 },
          { userId: 'u3', shareAmountPaise: 20000 },
          { userId: 'u4', shareAmountPaise: 10000 },
        ],
      });

      expect(result.map((p) => p.shareAmountPaise)).toEqual([40000, 30000, 20000, 10000]);
    });

    test('rejects exact shares that do not sum to total', () => {
      expect(() =>
        calculateSplits({
          totalAmountPaise: 100000,
          splitType: 'exact',
          participants: [
            { userId: 'u1', shareAmountPaise: 50000 },
            { userId: 'u2', shareAmountPaise: 40000 },
          ],
        })
      ).toThrow(/must equal expense total/i);
    });

    test('rejects negative or non-integer exact amounts', () => {
      expect(() =>
        calculateSplits({
          totalAmountPaise: 10000,
          splitType: 'exact',
          participants: [
            { userId: 'u1', shareAmountPaise: -100 },
            { userId: 'u2', shareAmountPaise: 10100 },
          ],
        })
      ).toThrow();
    });
  });

  describe('Percentage Split', () => {
    test('splits ₹2,000 (200000p) by 50/25/15/10%', () => {
      const result = calculateSplits({
        totalAmountPaise: 200000,
        splitType: 'percentage',
        participants: [
          { userId: 'u1', percentage: 50 },
          { userId: 'u2', percentage: 25 },
          { userId: 'u3', percentage: 15 },
          { userId: 'u4', percentage: 10 },
        ],
      });

      expect(result.map((p) => p.shareAmountPaise)).toEqual([100000, 50000, 30000, 20000]);
    });

    test('allocates fractional paise deterministically for 33.33 / 33.33 / 33.34%', () => {
      const result = calculateSplits({
        totalAmountPaise: 10000,
        splitType: 'percentage',
        participants: [
          { userId: 'u1', percentage: 33.33 },
          { userId: 'u2', percentage: 33.33 },
          { userId: 'u3', percentage: 33.34 },
        ],
      });

      const sum = result.reduce((acc, p) => acc + p.shareAmountPaise, 0);
      expect(sum).toBe(10000);
      expect(result[2].shareAmountPaise).toBe(3334);
    });

    test('rejects percentages not summing to 100', () => {
      expect(() =>
        calculateSplits({
          totalAmountPaise: 10000,
          splitType: 'percentage',
          participants: [
            { userId: 'u1', percentage: 60 },
            { userId: 'u2', percentage: 30 },
          ],
        })
      ).toThrow(/must total 100%/i);
    });
  });

  describe('Share-Based Split', () => {
    test('splits ₹1,200 (120000p) with 2:1:1 shares -> 60000, 30000, 30000', () => {
      const result = calculateSplits({
        totalAmountPaise: 120000,
        splitType: 'shares',
        participants: [
          { userId: 'u1', shareUnits: 2 },
          { userId: 'u2', shareUnits: 1 },
          { userId: 'u3', shareUnits: 1 },
        ],
      });

      expect(result.map((p) => p.shareAmountPaise)).toEqual([60000, 30000, 30000]);
    });

    test('handles odd remainder with shares 1:1:1 on 1000p -> 334, 333, 333', () => {
      const result = calculateSplits({
        totalAmountPaise: 1000,
        splitType: 'shares',
        participants: [
          { userId: 'u1', shareUnits: 1 },
          { userId: 'u2', shareUnits: 1 },
          { userId: 'u3', shareUnits: 1 },
        ],
      });

      expect(result.map((p) => p.shareAmountPaise)).toEqual([334, 333, 333]);
      expect(result.reduce((s, p) => s + p.shareAmountPaise, 0)).toBe(1000);
    });

    test('rejects zero total shares', () => {
      expect(() =>
        calculateSplits({
          totalAmountPaise: 1000,
          splitType: 'shares',
          participants: [
            { userId: 'u1', shareUnits: 0 },
            { userId: 'u2', shareUnits: 0 },
          ],
        })
      ).toThrow(/greater than zero/i);
    });
  });

  describe('General Validation', () => {
    test('rejects duplicate participants', () => {
      expect(() =>
        calculateSplits({
          totalAmountPaise: 1000,
          splitType: 'equal',
          participants: [{ userId: 'u1' }, { userId: 'u1' }],
        })
      ).toThrow(/duplicate/i);
    });

    test('rejects zero or negative totalAmountPaise', () => {
      expect(() =>
        calculateSplits({
          totalAmountPaise: 0,
          splitType: 'equal',
          participants: [{ userId: 'u1' }],
        })
      ).toThrow();
    });
  });
});
