const { body } = require('express-validator');
const { EXPENSE_CATEGORIES, SPLIT_TYPES } = require('../models/Expense');

const parseJsonArray = (val) => {
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch (_err) {
      return val;
    }
  }
  return val;
};

const createExpenseValidator = [
  body('groupId').notEmpty().withMessage('Group ID is required').isMongoId().withMessage('Invalid Group ID'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Expense title is required')
    .isLength({ max: 150 })
    .withMessage('Title cannot exceed 150 characters'),
  body('totalAmountPaise')
    .isInt({ min: 1 })
    .withMessage('Expense amount must be a positive integer in paise'),
  body('paidBy').notEmpty().withMessage('Payer is required').isMongoId().withMessage('Invalid payer ID'),
  body('splitType').isIn(SPLIT_TYPES).withMessage('Invalid split type'),
  body('participants')
    .customSanitizer(parseJsonArray)
    .isArray({ min: 1 })
    .withMessage('At least one participant is required'),
  body('category').optional().isIn(EXPENSE_CATEGORIES).withMessage('Invalid expense category'),
  body('expenseDate').optional().isISO8601().withMessage('Invalid expense date'),
];

const updateExpenseValidator = [
  body('title').optional().trim().notEmpty().isLength({ max: 150 }),
  body('totalAmountPaise').optional().isInt({ min: 1 }),
  body('paidBy').optional().isMongoId(),
  body('splitType').optional().isIn(SPLIT_TYPES),
  body('participants').optional().customSanitizer(parseJsonArray).isArray({ min: 1 }),
  body('category').optional().isIn(EXPENSE_CATEGORIES),
  body('expenseDate').optional().isISO8601(),
];

module.exports = {
  createExpenseValidator,
  updateExpenseValidator,
};
