'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, Briefcase, MessageSquare, Trophy, Calendar, Info, Trash2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  useNotifications,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/hooks/use-notifications';

type NotifType =
  | 'APPLICATION'
  | 'APPLICATION_UPDATE'
  | 'OFFER_RECEIVED'
  | 'MESSAGE'
  | 'INTERVIEW'
  | 'INTERVIEW_SCHEDULED'
  | 'ACHIEVEMENT'
  | 'SYSTEM'
  | 'SYSTEM_ALERT';

const TYPE_CONFIG: Record<NotifType, { icon: React.ReactNode; color: string; bg: string }> = {
  APPLICATION: { icon: <Briefcase className="w-4 h-4" />, color: 'text-blue-600', bg: 'bg-blue-50' },
  APPLICATION_UPDATE: { icon: <Briefcase className="w-4 h-4" />, color: 'text-blue-600', bg: 'bg-blue-50' },
  OFFER_RECEIVED: { icon: <Briefcase className="w-4 h-4" />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  MESSAGE: { icon: <MessageSquare className="w-4 h-4" />, color: 'text-purple-600', bg: 'bg-purple-50' },
  INTERVIEW: { icon: <Calendar className="w-4 h-4" />, color: 'text-green-600', bg: 'bg-green-50' },
  INTERVIEW_SCHEDULED: { icon: <Calendar className="w-4 h-4" />, color: 'text-green-600', bg: 'bg-green-50' },
  ACHIEVEMENT: { icon: <Trophy className="w-4 h-4" />, color: 'text-amber-500', bg: 'bg-amber-50' },
  SYSTEM: { icon: <Info className="w-4 h-4" />, color: 'text-surface-500', bg: 'bg-surface-100' },
  SYSTEM_ALERT: { icon: <Info className="w-4 h-4" />, color: 'text-surface-500', bg: 'bg-surface-100' },
};

function getTypeConfig(type: string) {
  return TYPE_CONFIG[(type as NotifType)] ?? TYPE_CONFIG.SYSTEM;
}

function timeAgoFromDate(dateStr: string) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationsPage() {
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const { data, isLoading } = useNotifications(1, 50);
  const deleteNotif = useDeleteNotification();
  const markAllRead = useMarkAllNotificationsRead();
  const markRead = useMarkNotificationRead();

  const notifs: any[] = Array.isArray(data) ? data : (data as any)?.data ?? [];
  const unreadCount = notifs.filter((n: any) => !n.readAt).length;
  const filtered = filter === 'ALL' ? notifs : notifs.filter((n: any) => !n.readAt);

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-navy-900">Notifications</h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {unreadCount > 0 ? `${unreadCount} unread notifications` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
            className="flex items-center gap-2 text-sm text-surface-600 hover:text-navy-800 transition-colors font-medium"
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 mb-4">
        {(['ALL', 'UNREAD'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn('text-xs font-semibold px-3.5 py-1.5 rounded-full transition-colors',
              filter === f ? 'bg-navy-800 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
            )}
          >
            {f} {f === 'UNREAD' && unreadCount > 0 && `(${unreadCount})`}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-surface-400" />
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="ia-card flex flex-col items-center justify-center py-20 text-center">
          <Bell className="w-10 h-10 text-surface-300 mb-3" />
          <p className="text-sm font-semibold text-surface-600">No {filter === 'UNREAD' ? 'unread' : ''} notifications</p>
        </div>
      )}

      {!isLoading && filtered.length > 0 && (
        <div className="ia-card divide-y divide-surface-50">
          {filtered.map((notif: any, i: number) => {
            const cfg = getTypeConfig(notif.type);
            const isRead = !!notif.readAt;
            return (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => { if (!isRead) markRead.mutate(notif.id); }}
                className={cn('flex items-start gap-4 p-4 hover:bg-surface-50 transition-colors cursor-pointer',
                  !isRead && 'bg-blue-50/30'
                )}
              >
                <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5', cfg.bg)}>
                  <span className={cfg.color}>{cfg.icon}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-navy-800">{notif.title}</span>
                    {!isRead && <span className="w-2 h-2 rounded-full bg-crimson-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-surface-600 mt-0.5 leading-relaxed">
                    {notif.message ?? notif.body ?? notif.content ?? ''}
                  </p>
                  <p className="text-xs text-surface-400 mt-1">
                    {timeAgoFromDate(notif.createdAt ?? notif.time ?? '')}
                  </p>
                </div>

                <button
                  onClick={(e) => { e.stopPropagation(); deleteNotif.mutate(notif.id); }}
                  disabled={deleteNotif.isPending}
                  className="p-1.5 rounded-lg hover:bg-surface-200 text-surface-400 hover:text-red-500 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </>
  );
}
