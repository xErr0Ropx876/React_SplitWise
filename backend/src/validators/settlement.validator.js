const { body } = require('express-validator');

const createSettlementValidator = [
  body('groupId').notEmpty().isMongoId().withMessage('Valid groupId is required'),
  body('paidBy').notEmpty().isMongoId().withMessage('Valid paidBy userId is required'),
  body('paidTo').notEmpty().isMongoId().withMessage('Valid paidTo userId is required'),
  body('amountPaise')
    .isInt({ min: 1 })
    .withMessage('Settlement amount must be a positive integer in paise'),
  body('notes').optional().trim().isLength({ max: 500 }),
  body('settlementDate').optional().isISO8601(),
];

module.exports = {
  createSettlementValidator,
};
