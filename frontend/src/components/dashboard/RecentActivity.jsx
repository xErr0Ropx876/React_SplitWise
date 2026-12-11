import React from 'react';
import { Activity } from 'lucide-react';
import { formatRelativeTime } from '../../utils/formatDate';

const ACTION_LABELS = {
  GROUP_CREATED: 'created group',
  GROUP_UPDATED: 'updated group details',
  MEMBER_ADDED: 'added a member',
  MEMBER_REMOVED: 'removed a member',
  EXPENSE_CREATED: 'added an expense',
  EXPENSE_UPDATED: 'updated an expense',
  EXPENSE_DELETED: 'deleted an expense',
  SETTLEMENT_CREATED: 'recorded a settlement',
  SETTLEMENT_REVERSED: 'reversed a settlement',
  INVITATION_SENT: 'sent an invitation',
  INVITATION_ACCEPTED: 'joined via invitation',
};

export default function RecentActivity({ activities = [] }) {
  return (
    <div className="nb-card p-5">
      <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-ink dark:border-[#E5E0D5]">
        <h3 className="font-serif text-lg font-bold">Recent Group Activity</h3>
        <span className="nb-badge bg-butter text-ink">AUDIT LOG</span>
      </div>
      {activities.length === 0 ? (
        <p className="font-mono text-xs text-muted py-8 text-center uppercase">
          No recent group activity.
        </p>
      ) : (
        <div className="space-y-3">
          {activities.map((log) => (
            <div key={log._id} className="flex items-start gap-3 text-sm">
              <div className="w-8 h-8 rounded-[4px] bg-lavender border-[1.5px] border-ink text-ink flex items-center justify-center shrink-0 mt-0.5">
                <Activity className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="leading-snug">
                  <span className="font-bold">{log.actorId?.name || 'Member'}</span>{' '}
                  {ACTION_LABELS[log.action] || log.action.toLowerCase()}
                  {log.metadata?.title ? ` "${log.metadata.title}"` : ''} in{' '}
                  <span className="font-bold">{log.groupId?.name || 'Group'}</span>
                </p>
                <p className="font-mono text-[10px] uppercase text-muted mt-0.5">
                  {formatRelativeTime(log.createdAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
