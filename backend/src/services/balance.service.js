const { Expense } = require('../models/Expense');
const Settlement = require('../models/Settlement');
const { Group } = require('../models/Group');
const { ApiError } = require('../utils/apiResponse');

/**
 * Pure calculation of member balances from expenses and settlements.
 * Net balance = (totalPaid - totalOwed) + settlementsPaid - settlementsReceived
 * Positive => member should receive money.
 * Negative => member owes money.
 *
 * @param {Object} params
 * @param {Array<{userId: any, name?: string, email?: string, profileImage?: string}>} params.members
 * @param {Array<Object>} params.expenses - Active (non-deleted) expenses
 * @param {Array<Object>} params.settlements - Completed settlements
 * @returns {Array<Object>}
 */
const computeGroupBalancesFromRecords = ({ members, expenses, settlements }) => {
  const balanceMap = new Map();

  for (const m of members) {
    const id = String(m.userId._id || m.userId);
    const userObj = m.userId._id ? m.userId : null;
    balanceMap.set(id, {
      userId: id,
      name: m.name || userObj?.name || 'Member',
      email: m.email || userObj?.email || '',
      profileImage: m.profileImage || userObj?.profileImage || '',
      paidPaise: 0,
      owedPaise: 0,
      settlementsPaidPaise: 0,
      settlementsReceivedPaise: 0,
      netBalancePaise: 0,
    });
  }

  const ensureEntry = (userId) => {
    const id = String(userId._id || userId);
    if (!balanceMap.has(id)) {
      const userObj = userId._id ? userId : null;
      balanceMap.set(id, {
        userId: id,
        name: userObj?.name || 'Former Member',
        email: userObj?.email || '',
        profileImage: userObj?.profileImage || '',
        paidPaise: 0,
        owedPaise: 0,
        settlementsPaidPaise: 0,
        settlementsReceivedPaise: 0,
        netBalancePaise: 0,
      });
    }
    return balanceMap.get(id);
  };

  for (const exp of expenses) {
    if (exp.isDeleted) continue;
    const payerEntry = ensureEntry(exp.paidBy);
    payerEntry.paidPaise += exp.totalAmountPaise;

    for (const part of exp.participants || []) {
      const partEntry = ensureEntry(part.userId);
      partEntry.owedPaise += part.shareAmountPaise;
    }
  }

  for (const st of settlements) {
    if (st.status !== 'completed') continue;
    const payerEntry = ensureEntry(st.paidBy);
    const receiverEntry = ensureEntry(st.paidTo);
    payerEntry.settlementsPaidPaise += st.amountPaise;
    receiverEntry.settlementsReceivedPaise += st.amountPaise;
  }

  const balances = [];
  for (const entry of balanceMap.values()) {
    entry.netBalancePaise =
      entry.paidPaise -
      entry.owedPaise +
      entry.settlementsPaidPaise -
      entry.settlementsReceivedPaise;
    balances.push(entry);
  }

  return balances;
};

/**
 * Fetches group records from MongoDB and computes authoritative balances.
 * @param {string} groupId
 */
const getGroupBalances = async (groupId) => {
  const group = await Group.findById(groupId).populate(
    'members.userId',
    'name email profileImage'
  );
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const [expenses, settlements] = await Promise.all([
    Expense.find({ groupId, isDeleted: false }).lean(),
    Settlement.find({ groupId, status: 'completed' }).lean(),
  ]);

  const balances = computeGroupBalancesFromRecords({
    members: group.members,
    expenses,
    settlements,
  });

  const totalGroupExpensePaise = expenses.reduce((sum, e) => sum + e.totalAmountPaise, 0);
  const totalSettledPaise = settlements.reduce((sum, s) => sum + s.amountPaise, 0);

  return {
    groupId: String(group._id),
    currency: group.currency,
    totalGroupExpensePaise,
    totalSettledPaise,
    balances,
  };
};

module.exports = {
  computeGroupBalancesFromRecords,
  getGroupBalances,
};
