const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const expenseService = require('../services/expense.service');
const { uploadBufferToStorage } = require('./user.controller');

const listExpenses = asyncHandler(async (req, res) => {
  const result = await expenseService.listExpenses(req.user._id, req.query);
  return sendSuccess(res, 200, 'Expenses fetched', result);
});

const listGroupExpenses = asyncHandler(async (req, res) => {
  const result = await expenseService.listExpenses(req.user._id, {
    ...req.query,
    groupId: req.params.groupId,
  });
  return sendSuccess(res, 200, 'Group expenses fetched', result);
});

const listMyExpenses = asyncHandler(async (req, res) => {
  const result = await expenseService.listExpenses(req.user._id, {
    ...req.query,
    memberId: req.user._id,
  });
  return sendSuccess(res, 200, 'My expenses fetched', result);
});

const createExpense = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (typeof payload.participants === 'string') {
    payload.participants = JSON.parse(payload.participants);
  }
  if (req.file) {
    payload.receiptUrl = await uploadBufferToStorage(req.file, 'splitwise-plus/receipts');
  }
  const expense = await expenseService.createExpense(req.user._id, payload);
  return sendSuccess(res, 201, 'Expense added successfully', { expense });
});

const getExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.getExpenseById(req.params.expenseId, req.user._id);
  return sendSuccess(res, 200, 'Expense fetched', { expense });
});

const updateExpense = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (typeof updates.participants === 'string') {
    updates.participants = JSON.parse(updates.participants);
  }
  if (req.file) {
    updates.receiptUrl = await uploadBufferToStorage(req.file, 'splitwise-plus/receipts');
  }
  const expense = await expenseService.updateExpense(req.params.expenseId, req.user._id, updates);
  return sendSuccess(res, 200, 'Expense updated successfully', { expense });
});

const deleteExpense = asyncHandler(async (req, res) => {
  const result = await expenseService.deleteExpense(req.params.expenseId, req.user._id);
  return sendSuccess(res, 200, result.message, result);
});

module.exports = {
  listExpenses,
  listGroupExpenses,
  listMyExpenses,
  createExpense,
  getExpense,
  updateExpense,
  deleteExpense,
};
