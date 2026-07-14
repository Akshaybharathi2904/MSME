import React, { useEffect, useState } from 'react';
import { Bell, Check, ExternalLink } from 'lucide-react';
import { notificationService } from '../../services';
import type { Notification } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export const NotificationDropdown = ({ onClose }: { onClose: () => void }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    notificationService.getAll().then(({ data }) => {
      setNotifications(data.notifications?.slice(0, 8) || []);
      setUnreadCount(data.unreadCount || 0);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const markAllRead = async () => {
    await notificationService.markAllRead();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const typeColors: Record<string, string> = {
    reminder: 'bg-blue-500', overdue: 'bg-red-500', expiry: 'bg-amber-500',
    update: 'bg-emerald-500', broadcast: 'bg-purple-500', system: 'bg-gray-400',
  };

  return (
    <div className="absolute right-0 top-full mt-2 w-80 card shadow-2xl z-50 animate-scale-in overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-slate-700/60">
        <div className="flex items-center gap-2">
          <Bell size={14} className="text-gray-600 dark:text-slate-400" />
          <span className="text-sm font-bold text-gray-900 dark:text-slate-100">Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-indigo-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold flex items-center gap-1">
            <Check size={11} /> Mark all read
          </button>
        )}
      </div>

      <div className="max-h-72 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-700/60">
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <div className="skeleton w-2 h-2 rounded-full mt-1.5" />
                <div className="flex-1 space-y-1.5">
                  <div className="skeleton h-3 w-3/4" />
                  <div className="skeleton h-2.5 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-10 text-center">
            <Bell size={22} className="mx-auto text-gray-300 dark:text-slate-600 mb-2" />
            <p className="text-sm text-gray-500 dark:text-slate-400">No notifications</p>
          </div>
        ) : (
          notifications.map(n => (
            <div key={n._id} className={`flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors ${!n.isRead ? 'bg-indigo-50/40 dark:bg-indigo-500/5' : ''}`}>
              <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${typeColors[n.type] || 'bg-gray-400'}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-semibold text-gray-900 dark:text-slate-100 ${!n.isRead ? 'font-bold' : ''}`}>{n.title}</p>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                </p>
              </div>
              {!n.isRead && <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 flex-shrink-0" />}
            </div>
          ))
        )}
      </div>

      <div className="px-4 py-2.5 border-t border-gray-100 dark:border-slate-700/60 flex items-center justify-between">
        <button
          onClick={() => { navigate('/notifications'); onClose(); }}
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
        >
          View all notifications <ExternalLink size={10} />
        </button>
        <button onClick={onClose} className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-slate-300">Close</button>
      </div>
    </div>
  );
};
