const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Food',
  'Restaurants',
  'Groceries',
  'Transportation',
  'Accommodation',
  'Shopping',
  'Entertainment',
  'Healthcare',
  'Education',
  'Utilities',
  'Travel',
  'Sports',
  'Other',
];

const SPLIT_TYPES = ['equal', 'exact', 'percentage', 'shares'];

const participantSubSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    shareAmountPaise: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => Number.isInteger(v) && v >= 0,
        message: 'shareAmountPaise must be a non-negative integer',
      },
    },
    percentage: {
      type: Number,
      min: 0,
      max: 100,
    },
    shareUnits: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    groupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      minlength: [1, 'Title is required'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    totalAmountPaise: {
      type: Number,
      required: [true, 'Expense amount is required'],
      validate: {
        validator: (v) => Number.isInteger(v) && v > 0,
        message: 'totalAmountPaise must be a positive integer',
      },
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    originalAmountPaise: {
      type: Number,
    },
    originalCurrency: {
      type: String,
      uppercase: true,
      trim: true,
    },
    exchangeRate: {
      type: Number,
    },
    conversionTimestamp: {
      type: Date,
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    participants: {
      type: [participantSubSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'At least one participant is required',
      },
    },
    splitType: {
      type: String,
      enum: SPLIT_TYPES,
      required: true,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'Other',
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    expenseDate: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ groupId: 1, isDeleted: 1, expenseDate: -1 });
expenseSchema.index({ paidBy: 1, isDeleted: 1 });
expenseSchema.index({ 'participants.userId': 1, isDeleted: 1 });
expenseSchema.index({ category: 1, expenseDate: -1 });

module.exports = {
  Expense: mongoose.model('Expense', expenseSchema),
  EXPENSE_CATEGORIES,
  SPLIT_TYPES,
};
