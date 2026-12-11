const { Expense } = require('../models/Expense');
const { Group } = require('../models/Group');
const Settlement = require('../models/Settlement');
const { Notification } = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { getGroupBalances } = require('./balance.service');
const { calculateSimplifiedSettlements } = require('./debtSimplification.service');
const { ApiError } = require('../utils/apiResponse');

const resolveDateRange = ({ range, startDate, endDate }) => {
  const now = new Date();
  let start = null;
  let end = new Date(now);
  end.setHours(23, 59, 59, 999);

  switch (range) {
    case 'current_month':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'previous_month':
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      break;
    case 'last_3_months':
      start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      break;
    case 'last_6_months':
      start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      break;
    case 'current_year':
      start = new Date(now.getFullYear(), 0, 1);
      break;
    case 'custom':
      if (startDate) start = new Date(startDate);
      if (endDate) {
        end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
      }
      break;
    default:
      start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
      break;
  }

  return { start, end };
};

const getDashboardData = async (userId) => {
  const groups = await Group.find({ 'members.userId': userId, isArchived: false })
    .populate('members.userId', 'name email profileImage')
    .lean();

  const groupIds = groups.map((g) => g._id);

  const [groupBalanceResults, recentExpenses, recentActivity, unreadNotifications] =
    await Promise.all([
      Promise.all(groupIds.map((id) => getGroupBalances(id))),
      Expense.find({ groupId: { $in: groupIds }, isDeleted: false })
        .populate('paidBy', 'name email profileImage')
        .populate('groupId', 'name category')
        .sort({ expenseDate: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      ActivityLog.find({ groupId: { $in: groupIds } })
        .populate('actorId', 'name email')
        .populate('groupId', 'name')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Notification.find({ userId })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

  let totalExpensesPaise = 0;
  let totalPaidByUserPaise = 0;
  let totalOwedPaise = 0;
  let totalToReceivePaise = 0;
  let pendingSettlementsCount = 0;
  const pendingSettlements = [];

  const groupSpending = [];

  for (let idx = 0; idx < groups.length; idx += 1) {
    const grp = groups[idx];
    const summary = groupBalanceResults[idx];
    totalExpensesPaise += summary.totalGroupExpensePaise;

    const myBal = summary.balances.find((b) => String(b.userId) === String(userId));
    if (myBal) {
      totalPaidByUserPaise += myBal.paidPaise;
      if (myBal.netBalancePaise < 0) {
        totalOwedPaise += -myBal.netBalancePaise;
      } else if (myBal.netBalancePaise > 0) {
        totalToReceivePaise += myBal.netBalancePaise;
      }
    }

    const simplified = calculateSimplifiedSettlements(summary.balances);
    const mySimplified = simplified.filter(
      (t) => t.from === String(userId) || t.to === String(userId)
    );
    pendingSettlementsCount += mySimplified.length;
    for (const s of mySimplified) {
      pendingSettlements.push({
        groupId: String(grp._id),
        groupName: grp.name,
        ...s,
      });
    }

    groupSpending.push({
      groupId: String(grp._id),
      groupName: grp.name,
      totalPaise: summary.totalGroupExpensePaise,
      paidByMePaise: myBal ? myBal.paidPaise : 0,
      mySharePaise: myBal ? myBal.owedPaise : 0,
    });
  }

  // Monthly & category breakdown across user's groups (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const allExpenses = await Expense.find({
    groupId: { $in: groupIds },
    isDeleted: false,
    expenseDate: { $gte: sixMonthsAgo },
  }).lean();

  const monthlyMap = new Map();
  const categoryMap = new Map();

  for (const exp of allExpenses) {
    const d = new Date(exp.expenseDate);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + exp.totalAmountPaise);
    categoryMap.set(exp.category, (categoryMap.get(exp.category) || 0) + exp.totalAmountPaise);
  }

  const monthlyTrend = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, totalPaise]) => ({
      month,
      totalPaise,
      totalRupees: Number((totalPaise / 100).toFixed(2)),
    }));

  const categoryBreakdown = Array.from(categoryMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, totalPaise]) => ({
      category,
      totalPaise,
      totalRupees: Number((totalPaise / 100).toFixed(2)),
    }));

  return {
    summary: {
      totalExpensesPaise,
      totalPaidByUserPaise,
      totalOwedPaise,
      totalToReceivePaise,
      activeGroupsCount: groups.length,
      pendingSettlementsCount,
    },
    charts: {
      monthlyTrend,
      categoryBreakdown,
      groupSpending,
      paidVsOwed: [
        { name: 'Paid', amountPaise: totalPaidByUserPaise, amountRupees: totalPaidByUserPaise / 100 },
        { name: 'To Receive', amountPaise: totalToReceivePaise, amountRupees: totalToReceivePaise / 100 },
        { name: 'Owed', amountPaise: totalOwedPaise, amountRupees: totalOwedPaise / 100 },
      ],
    },
    recentTransactions: recentExpenses,
    recentActivity,
    pendingSettlements: pendingSettlements.slice(0, 8),
    recentNotifications: unreadNotifications,
  };
};

const getPersonalAnalytics = async (userId, query = {}) => {
  const { start, end } = resolveDateRange(query);
  const groups = await Group.find({ 'members.userId': userId }).select('_id name').lean();
  const groupIds = groups.map((g) => g._id);

  const dateFilter = {};
  if (start) dateFilter.$gte = start;
  if (end) dateFilter.$lte = end;

  const expenseFilter = {
    groupId: { $in: groupIds },
    isDeleted: false,
    ...(Object.keys(dateFilter).length > 0 ? { expenseDate: dateFilter } : {}),
  };

  const expenses = await Expense.find(expenseFilter).populate('groupId', 'name').lean();

  let totalGroupExpensesPaise = 0;
  let personalPaidPaise = 0;
  let personalSharePaise = 0;
  const monthlyMap = new Map();
  const categoryMap = new Map();
  const groupMap = new Map();

  for (const exp of expenses) {
    totalGroupExpensesPaise += exp.totalAmountPaise;
    const isPayer = String(exp.paidBy) === String(userId);
    if (isPayer) personalPaidPaise += exp.totalAmountPaise;

    const myPart = exp.participants.find((p) => String(p.userId) === String(userId));
    const myShare = myPart ? myPart.shareAmountPaise : 0;
    personalSharePaise += myShare;

    const d = new Date(exp.expenseDate);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const prevMonth = monthlyMap.get(monthKey) || { totalPaise: 0, mySharePaise: 0, myPaidPaise: 0 };
    monthlyMap.set(monthKey, {
      totalPaise: prevMonth.totalPaise + exp.totalAmountPaise,
      mySharePaise: prevMonth.mySharePaise + myShare,
      myPaidPaise: prevMonth.myPaidPaise + (isPayer ? exp.totalAmountPaise : 0),
    });

    categoryMap.set(exp.category, (categoryMap.get(exp.category) || 0) + myShare);

    const gName = exp.groupId?.name || 'Group';
    groupMap.set(gName, (groupMap.get(gName) || 0) + exp.totalAmountPaise);
  }

  return {
    summary: {
      expenseCount: expenses.length,
      totalGroupExpensesPaise,
      personalPaidPaise,
      personalSharePaise,
    },
    monthlySpending: Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, vals]) => ({
        month,
        totalRupees: vals.totalPaise / 100,
        myShareRupees: vals.mySharePaise / 100,
        myPaidRupees: vals.myPaidPaise / 100,
      })),
    categoryBreakdown: Array.from(categoryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, paise]) => ({
        category,
        totalPaise: paise,
        totalRupees: paise / 100,
      })),
    groupComparison: Array.from(groupMap.entries()).map(([groupName, paise]) => ({
      groupName,
      totalPaise: paise,
      totalRupees: paise / 100,
    })),
  };
};

const getGroupAnalytics = async (groupId, userId, query = {}) => {
  const group = await Group.findById(groupId).populate('members.userId', 'name email');
  if (!group) throw new ApiError(404, 'Group not found');

  const isMember = group.members.some((m) => String(m.userId._id) === String(userId));
  if (!isMember) throw new ApiError(403, 'Not authorized to view this group analytics');

  const { start, end } = resolveDateRange(query);
  const dateFilter = {};
  if (start) dateFilter.$gte = start;
  if (end) dateFilter.$lte = end;

  const [expenses, settlements, balanceSummary] = await Promise.all([
    Expense.find({
      groupId,
      isDeleted: false,
      ...(Object.keys(dateFilter).length > 0 ? { expenseDate: dateFilter } : {}),
    })
      .populate('paidBy', 'name')
      .lean(),
    Settlement.find({ groupId, status: 'completed' }).lean(),
    getGroupBalances(groupId),
  ]);

  const categoryMap = new Map();
  const monthlyMap = new Map();
  const memberPaidMap = new Map();

  for (const m of group.members) {
    memberPaidMap.set(String(m.userId._id), {
      name: m.userId.name,
      paidPaise: 0,
    });
  }

  for (const exp of expenses) {
    categoryMap.set(exp.category, (categoryMap.get(exp.category) || 0) + exp.totalAmountPaise);
    const d = new Date(exp.expenseDate);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + exp.totalAmountPaise);

    const pId = String(exp.paidBy?._id || exp.paidBy);
    if (memberPaidMap.has(pId)) {
      memberPaidMap.get(pId).paidPaise += exp.totalAmountPaise;
    }
  }

  return {
    groupId: String(group._id),
    groupName: group.name,
    totalSpendingPaise: expenses.reduce((s, e) => s + e.totalAmountPaise, 0),
    totalSettledPaise: settlements.reduce((s, st) => s + st.amountPaise, 0),
    balances: balanceSummary.balances,
    simplifiedSettlements: calculateSimplifiedSettlements(balanceSummary.balances),
    categoryBreakdown: Array.from(categoryMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, paise]) => ({
        category,
        totalPaise: paise,
        totalRupees: paise / 100,
      })),
    monthlyComparison: Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, paise]) => ({
        month,
        totalPaise: paise,
        totalRupees: paise / 100,
      })),
    memberContributions: Array.from(memberPaidMap.values()).map((m) => ({
      name: m.name,
      paidPaise: m.paidPaise,
      paidRupees: m.paidPaise / 100,
    })),
  };
};

module.exports = {
  getDashboardData,
  getPersonalAnalytics,
  getGroupAnalytics,
};
