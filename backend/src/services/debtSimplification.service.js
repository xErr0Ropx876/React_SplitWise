const { ApiError } = require('../utils/apiResponse');

/**
 * Debt Simplification Engine (Greedy Two-Pointer Heuristic).
 *
 * Matches largest debtors against largest creditors to reduce unnecessary
 * transfers in O(N log N) time using integer paise.
 *
 * Note: A greedy two-pointer algorithm is a practical heuristic and does NOT
 * guarantee the globally minimum possible transaction count for every arbitrary
 * input (finding the exact minimum is NP-hard / subset-sum related).
 *
 * Suggested transfers are advisory only and do NOT alter balances until a
 * settlement is explicitly recorded.
 *
 * @param {Array<{userId: string, name?: string, netBalancePaise: number}>} groupBalances
 * @returns {Array<{from: string, fromName?: string, to: string, toName?: string, amountPaise: number}>}
 */
const calculateSimplifiedSettlements = (groupBalances) => {
  if (!Array.isArray(groupBalances)) {
    throw new ApiError(400, 'groupBalances must be an array');
  }

  let totalSum = 0;
  const creditors = [];
  const debtors = [];

  for (const item of groupBalances) {
    const balance = item.netBalancePaise;
    if (!Number.isInteger(balance)) {
      throw new ApiError(400, 'All net balances must be integers in paise');
    }
    totalSum += balance;

    if (balance > 0) {
      creditors.push({
        userId: String(item.userId),
        name: item.name || String(item.userId),
        amountPaise: balance,
      });
    } else if (balance < 0) {
      debtors.push({
        userId: String(item.userId),
        name: item.name || String(item.userId),
        amountPaise: -balance,
      });
    }
  }

  if (totalSum !== 0) {
    throw new ApiError(
      500,
      `Group balance invariant violated: total net balance is ${totalSum} paise instead of 0`
    );
  }

  // Deterministic ordering: largest amounts first, tie-break by userId
  creditors.sort((a, b) => b.amountPaise - a.amountPaise || a.userId.localeCompare(b.userId));
  debtors.sort((a, b) => b.amountPaise - a.amountPaise || a.userId.localeCompare(b.userId));

  const transfers = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transferPaise = Math.min(debtor.amountPaise, creditor.amountPaise);

    if (transferPaise > 0) {
      transfers.push({
        from: debtor.userId,
        fromName: debtor.name,
        to: creditor.userId,
        toName: creditor.name,
        amountPaise: transferPaise,
      });
    }

    debtor.amountPaise -= transferPaise;
    creditor.amountPaise -= transferPaise;

    if (debtor.amountPaise === 0) i += 1;
    if (creditor.amountPaise === 0) j += 1;
  }

  return transfers;
};

module.exports = {
  calculateSimplifiedSettlements,
};
