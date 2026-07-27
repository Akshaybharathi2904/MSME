import React, { useEffect, useState } from 'react';
import { Bell, Check, Trash2, CheckCheck, Clock, AlertTriangle, Info, Megaphone, Zap } from 'lucide-react';
import { notificationService } from '../services';
import type { Notification } from '../types';
import { formatDistanceToNow, format } from 'date-fns';
import toast from 'react-hot-toast';

const typeConfig: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  reminder: { icon: Clock,          color: 'var(--info-text)',    bg: 'var(--info-bg)',    label: 'Reminder' },
  overdue:  { icon: AlertTriangle,  color: 'var(--danger-text)',  bg: 'var(--danger-bg)',  label: 'Overdue' },
  expiry:   { icon: AlertTriangle,  color: 'var(--warning-text)', bg: 'var(--warning-bg)', label: 'Expiry' },
  update:   { icon: Info,           color: 'var(--success-text)', bg: 'var(--success-bg)', label: 'Update' },
  broadcast:{ icon: Megaphone,      color: '#A78BFA',             bg: 'rgba(139,92,246,0.1)', label: 'Broadcast' },
  system:   { icon: Zap,            color: 'var(--text-secondary)', bg: 'var(--bg-secondary)', label: 'System' },
};

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await notificationService.getAll();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount || 0);
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success('All notifications marked as read');
    } catch { toast.error('Failed to update'); }
  };

  const markOneRead = async (id: string) => {
    try {
      await notificationService.markOneRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* ignore */ }
  };

  const deleteNotification = async (id: string) => {
    try {
      await notificationService.delete(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
      toast.success('Notification deleted');
    } catch { toast.error('Failed to delete'); }
  };

  const groupedNotifications = notifications.reduce((acc, n) => {
    const date = format(new Date(n.createdAt), 'yyyy-MM-dd');
    if (!acc[date]) acc[date] = [];
    acc[date].push(n);
    return acc;
  }, {} as Record<string, Notification[]>);

  const formatGroupDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd')) return 'Today';
    if (format(date, 'yyyy-MM-dd') === format(yesterday, 'yyyy-MM-dd')) return 'Yesterday';
    return format(date, 'dd MMMM yyyy');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead} className="btn-secondary flex items-center gap-2 text-sm">
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total',  value: notifications.length,              color: 'var(--text-primary)' },
          { label: 'Unread', value: unreadCount,                        color: 'var(--primary-text)' },
          { label: 'Read',   value: notifications.length - unreadCount, color: 'var(--success-text)' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card p-4 text-center">
            <p className="text-2xl font-bold" style={{ color }}>{value}</p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Notifications list */}
      {loading ? (
        <div className="card overflow-hidden" style={{ borderColor: 'var(--border)' }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3 p-4" style={{ borderBottom: '1px solid var(--border)' }}>
              <div className="skeleton w-9 h-9 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-3/4" />
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: 'var(--primary-subtle)' }}>
            <Bell size={28} style={{ color: 'var(--primary-text)' }} />
          </div>
          <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>No notifications yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>You'll be notified about deadlines and updates here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedNotifications)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([date, items]) => (
              <div key={date}>
                <p className="section-label px-1">{formatGroupDate(date)}</p>
                <div className="card overflow-hidden">
                  {items.map((n, idx) => {
                    const config = typeConfig[n.type] || typeConfig.system;
                    const Icon = config.icon;
                    return (
                      <div key={n._id}
                        className="flex gap-3 p-4 transition-colors"
                        style={{
                          borderBottom: idx < items.length - 1 ? '1px solid var(--border)' : 'none',
                          backgroundColor: !n.isRead ? 'var(--primary-subtle)' : 'transparent',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = !n.isRead ? 'var(--primary-subtle)' : 'transparent')}>
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: config.bg }}>
                          <Icon size={16} style={{ color: config.color }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 mb-0.5">
                                <p className="text-sm" style={{ color: 'var(--text-primary)', fontWeight: n.isRead ? 500 : 700 }}>{n.title}</p>
                                {!n.isRead && <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: 'var(--primary)' }} />}
                              </div>
                              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{n.message}</p>
                              <div className="flex items-center gap-3 mt-2">
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                                  style={{ backgroundColor: config.bg, color: config.color }}>{config.label}</span>
                                <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {!n.isRead && (
                                <button onClick={() => markOneRead(n._id)} title="Mark as read"
                                  className="p-1.5 rounded-lg transition-colors"
                                  style={{ color: 'var(--text-tertiary)' }}
                                  onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--success-bg)'; e.currentTarget.style.color = 'var(--success-text)'; }}
                                  onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--text-tertiary)'; }}>
                                  <Check size={13} />
                                </button>
                              )}
                              <button onClick={() => deleteNotification(n._id)} title="Delete"
                                className="p-1.5 rounded-lg transition-colors"
                                style={{ color: 'var(--text-tertiary)' }}
                                onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--danger-bg)'; e.currentTarget.style.color = 'var(--danger-text)'; }}
                                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--text-tertiary)'; }}>
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
