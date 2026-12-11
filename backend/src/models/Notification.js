const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'group_invitation',
  'invitation_accepted',
  'expense_created',
  'expense_updated',
  'expense_deleted',
  'settlement_created',
  'settlement_reversed',
  'payment_reminder',
  'member_added',
  'member_removed',
];

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    relatedGroupId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = {
  Notification: mongoose.model('Notification', notificationSchema),
  NOTIFICATION_TYPES,
};
