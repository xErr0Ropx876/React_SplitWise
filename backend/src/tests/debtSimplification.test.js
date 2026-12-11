const { calculateSimplifiedSettlements } = require('../services/debtSimplification.service');

describe('Debt Simplification Engine (debtSimplification.service)', () => {
  test('simplifies A=+600, B=-400, C=-200 into B->A 400 and C->A 200', () => {
    const balances = [
      { userId: 'A', name: 'Member A', netBalancePaise: 60000 },
      { userId: 'B', name: 'Member B', netBalancePaise: -40000 },
      { userId: 'C', name: 'Member C', netBalancePaise: -20000 },
    ];

    const transfers = calculateSimplifiedSettlements(balances);
    expect(transfers).toEqual([
      { from: 'B', fromName: 'Member B', to: 'A', toName: 'Member A', amountPaise: 40000 },
      { from: 'C', fromName: 'Member C', to: 'A', toName: 'Member A', amountPaise: 20000 },
    ]);
  });

  test('ignores zero balances', () => {
    const balances = [
      { userId: 'A', netBalancePaise: 5000 },
      { userId: 'B', netBalancePaise: 0 },
      { userId: 'C', netBalancePaise: -5000 },
    ];

    const transfers = calculateSimplifiedSettlements(balances);
    expect(transfers).toEqual([
      { from: 'C', fromName: 'C', to: 'A', toName: 'A', amountPaise: 5000 },
    ]);
  });

  test('handles multi-creditor multi-debtor chain and preserves zero-sum', () => {
    const balances = [
      { userId: 'u1', netBalancePaise: 50000 },
      { userId: 'u2', netBalancePaise: 25000 },
      { userId: 'u3', netBalancePaise: -40000 },
      { userId: 'u4', netBalancePaise: -35000 },
    ];

    const transfers = calculateSimplifiedSettlements(balances);
    const netEffect = { u1: 0, u2: 0, u3: 0, u4: 0 };
    for (const t of transfers) {
      netEffect[t.from] -= t.amountPaise;
      netEffect[t.to] += t.amountPaise;
    }

    expect(netEffect.u1).toBe(50000);
    expect(netEffect.u2).toBe(25000);
    expect(netEffect.u3).toBe(-40000);
    expect(netEffect.u4).toBe(-35000);
  });

  test('throws if total net balance is non-zero', () => {
    expect(() =>
      calculateSimplifiedSettlements([
        { userId: 'A', netBalancePaise: 100 },
        { userId: 'B', netBalancePaise: -50 },
      ])
    ).toThrow(/invariant violated/i);
  });
});
