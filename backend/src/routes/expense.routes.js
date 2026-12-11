const express = require('express');
const expenseController = require('../controllers/expense.controller');
const { protect } = require('../middleware/auth.middleware');
const { requireGroupMember } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');
const {
  createExpenseValidator,
  updateExpenseValidator,
} = require('../validators/expense.validator');

const router = express.Router();

router.use(protect);

router.get('/', expenseController.listExpenses);
router.get('/my', expenseController.listMyExpenses);
router.get('/group/:groupId', requireGroupMember(), expenseController.listGroupExpenses);

router.post(
  '/',
  upload.single('receipt'),
  createExpenseValidator,
  validate,
  expenseController.createExpense
);

router.get('/:expenseId', expenseController.getExpense);
router.put(
  '/:expenseId',
  upload.single('receipt'),
  updateExpenseValidator,
  validate,
  expenseController.updateExpense
);
router.delete('/:expenseId', expenseController.deleteExpense);

module.exports = router;
