const { computeGroupBalancesFromRecords } = require('../services/balance.service');

describe('Balance Calculation Engine (balance.service)', () => {
  const members = [
    { userId: 'rahul', name: 'Rahul' },
    { userId: 'a', name: 'Member A' },
    { userId: 'b', name: 'Member B' },
    { userId: 'c', name: 'Member C' },
  ];

  test('computes net balances for a single equal expense (Rahul pays ₹1,200)', () => {
    const expenses = [
      {
        isDeleted: false,
        totalAmountPaise: 120000,
        paidBy: 'rahul',
        participants: [
          { userId: 'rahul', shareAmountPaise: 30000 },
          { userId: 'a', shareAmountPaise: 30000 },
          { userId: 'b', shareAmountPaise: 30000 },
          { userId: 'c', shareAmountPaise: 30000 },
        ],
      },
    ];

    const balances = computeGroupBalancesFromRecords({
      members,
      expenses,
      settlements: [],
    });

    const byId = Object.fromEntries(balances.map((b) => [b.userId, b]));
    expect(byId.rahul.netBalancePaise).toBe(90000);
    expect(byId.a.netBalancePaise).toBe(-30000);
    expect(byId.b.netBalancePaise).toBe(-30000);
    expect(byId.c.netBalancePaise).toBe(-30000);

    const sum = balances.reduce((acc, b) => acc + b.netBalancePaise, 0);
    expect(sum).toBe(0);
  });

  test('accounts for partial settlements and ignores reversed settlements & deleted expenses', () => {
    const expenses = [
      {
        isDeleted: false,
        totalAmountPaise: 120000,
        paidBy: 'rahul',
        participants: [
          { userId: 'rahul', shareAmountPaise: 30000 },
          { userId: 'a', shareAmountPaise: 30000 },
          { userId: 'b', shareAmountPaise: 30000 },
          { userId: 'c', shareAmountPaise: 30000 },
        ],
      },
      {
        isDeleted: true,
        totalAmountPaise: 50000,
        paidBy: 'a',
        participants: [
          { userId: 'a', shareAmountPaise: 25000 },
          { userId: 'b', shareAmountPaise: 25000 },
        ],
      },
    ];

    const settlements = [
      {
        status: 'completed',
        paidBy: 'a',
        paidTo: 'rahul',
        amountPaise: 10000, // Partial ₹100
      },
      {
        status: 'reversed',
        paidBy: 'b',
        paidTo: 'rahul',
        amountPaise: 30000,
      },
    ];

    const balances = computeGroupBalancesFromRecords({
      members,
      expenses,
      settlements,
    });

    const byId = Object.fromEntries(balances.map((b) => [b.userId, b]));
    expect(byId.rahul.netBalancePaise).toBe(80000);
    expect(byId.a.netBalancePaise).toBe(-20000);
    expect(byId.b.netBalancePaise).toBe(-30000);
    expect(byId.c.netBalancePaise).toBe(-30000);

    const sum = balances.reduce((acc, b) => acc + b.netBalancePaise, 0);
    expect(sum).toBe(0);
  });
});
