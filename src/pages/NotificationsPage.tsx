import { useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { EmptyState, SectionHeader } from '../components/StatePrimitives';
import { NotificationItem } from '../types';

interface NotificationsPageProps {
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationsPage({
  notifications,
  onMarkRead,
  onMarkAllRead,
}: NotificationsPageProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = notifications.filter((n) => (filter === 'unread' ? !n.read : true));
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Notifications"
        subtitle="Tournament check-ins, squad invites, community replies, and new followers."
        isDemoNotice
        action={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-2 rounded-lg border border-[#262B3D] bg-[#11141D] px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#191D2A] transition-colors whitespace-nowrap"
            >
              <CheckCheck className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
              Mark All Read
            </button>
          ) : undefined
        }
      />

      <div className="inline-flex items-center gap-1 rounded-lg bg-[#101219] p-1 border border-[#1E2230]">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            filter === 'all' ? 'bg-[#7C3AED] text-white' : 'text-[#9BA3B4] hover:text-white'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
            filter === 'unread' ? 'bg-[#7C3AED] text-white' : 'text-[#9BA3B4] hover:text-white'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="All caught up"
          description="You have no unread notifications in this filter."
          actionLabel="View All Notifications"
          onAction={() => setFilter('all')}
        />
      ) : (
        <div className="rounded-xl border border-[#1E2230] bg-[#101219] divide-y divide-[#1C202E]">
          {visible.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs text-[#8A93A6] capitalize">
                  {item.type} · {item.createdAt} · {item.read ? 'Read' : 'Unread'}
                </p>
                <h2 className="mt-1 text-sm font-semibold text-[#F4F5F8]">{item.title}</h2>
                <p className="mt-0.5 text-xs text-[#9BA3B4]">{item.detail}</p>
              </div>
              {!item.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(item.id)}
                  className="rounded-lg border border-[#262B3D] bg-[#151824] px-3 py-1.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE] transition-colors whitespace-nowrap shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
