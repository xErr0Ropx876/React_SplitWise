const SOCKET_EVENTS = {
  EXPENSE_CREATED: 'expense:created',
  EXPENSE_UPDATED: 'expense:updated',
  EXPENSE_DELETED: 'expense:deleted',
  SETTLEMENT_CREATED: 'settlement:created',
  SETTLEMENT_REVERSED: 'settlement:reversed',
  GROUP_MEMBER_ADDED: 'group:member_added',
  GROUP_MEMBER_REMOVED: 'group:member_removed',
  NOTIFICATION_NEW: 'notification:new',
};

module.exports = SOCKET_EVENTS;
