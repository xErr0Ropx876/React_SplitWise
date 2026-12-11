import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import EmptyState from '../components/common/EmptyState';
import { formatRelativeTime } from '../utils/formatDate';

export default function Notifications() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="nb-badge bg-coral text-ink mb-2">
            {unreadCount} UNREAD
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">Notifications</h1>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllAsRead} className="nb-btn bg-butter text-ink">
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up!"
          description="You have no notifications yet."
        />
      ) : (
        <div className="nb-card divide-y-[1.5px] divide-ink/20 dark:divide-[#E5E0D5]/20">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`p-4 flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-butter/40 dark:bg-[#34312C] border-l-4 border-l-coral' : ''
              }`}
            >
              <div>
                <p className={`text-sm ${!n.isRead ? 'font-bold' : ''}`}>{n.message}</p>
                <p className="font-mono text-[11px] text-muted uppercase mt-1">
                  {formatRelativeTime(n.createdAt)}
                </p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markAsRead(n._id)}
                  className="nb-badge bg-paper text-ink hover:bg-mint shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
