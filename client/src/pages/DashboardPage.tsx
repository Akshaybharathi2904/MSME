import React, { useEffect, useState } from 'react';
import {
  CheckSquare, FileText, AlertTriangle, Clock, TrendingUp,
  Calendar, Plus, Upload, BarChart3, Bot, ArrowRight,
  Zap, Shield, Bell
} from 'lucide-react';
import { complianceService, documentService } from '../services';
import type { ComplianceStats, Compliance, Document } from '../types';
import { statusBadge, priorityBadge } from '../components/ui/Badge';
import { format, differenceInDays } from 'date-fns';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Circular progress indicator
const ComplianceScore = ({ percentage }: { percentage: number }) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const color = percentage >= 80 ? '#10b981' : percentage >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="128" height="128" className="-rotate-90">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="currentColor" strokeWidth="8"
          className="text-gray-100 dark:text-slate-700" />
        <circle cx="64" cy="64" r={radius} fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-gray-900 dark:text-slate-100">{percentage}%</span>
        <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">Score</span>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color, sub, delay = '' }: any) => (
  <div className={`stat-card animate-fade-in-up ${delay}`}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-gray-500 dark:text-slate-400 mb-2">{label}</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-slate-100">{value}</p>
        {sub && <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">{sub}</p>}
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={18} className="text-white" />
      </div>
    </div>
  </div>
);

const QuickAction = ({ icon: Icon, label, to, color }: any) => {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(to)}
      className="quick-action"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} group-hover:scale-110 transition-transform`}>
        <Icon size={18} className="text-white" />
      </div>
      <span className="text-xs font-semibold text-gray-700 dark:text-slate-300 text-center leading-tight">{label}</span>
    </button>
  );
};

const SkeletonCard = () => (
  <div className="stat-card">
    <div className="skeleton h-4 w-20 mb-3" />
    <div className="skeleton h-8 w-16" />
  </div>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState<ComplianceStats | null>(null);
  const [recentCompliances, setRecentCompliances] = useState<Compliance[]>([]);
  const [expiringDocs, setExpiringDocs] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);

  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';

  useEffect(() => {
    setLoading(true);
    Promise.all([
      complianceService.getStats(),
      complianceService.getAll({ limit: 6, status: 'pending' }),
      documentService.getExpiring(),
    ]).then(([statsRes, compliancesRes, docsRes]) => {
      setStats(statsRes.data.stats);
      setRecentCompliances(compliancesRes.data.compliances);
      setExpiringDocs(docsRes.data.documents);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [location.key]);

  const getDeadlineColor = (dueDate?: string) => {
    if (!dueDate) return 'bg-gray-400';
    const days = differenceInDays(new Date(dueDate), new Date());
    if (days < 0) return 'bg-red-500';
    if (days <= 7) return 'bg-red-400';
    if (days <= 30) return 'bg-amber-400';
    return 'bg-emerald-400';
  };

  const getDeadlineDays = (dueDate?: string) => {
    if (!dueDate) return null;
    const days = differenceInDays(new Date(dueDate), new Date());
    if (days < 0) return `${Math.abs(days)}d overdue`;
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `${days}d left`;
  };

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-start justify-between animate-fade-in-up">
        <div>
          <h1 className="page-title">
            {greeting}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="page-subtitle">Here's your compliance overview for {format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-emerald-500/20">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">System Active</span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard icon={CheckSquare} label="Total" value={stats?.total || 0} color="bg-indigo-500" delay="stagger-1" />
            <StatCard icon={TrendingUp} label="Completed" value={stats?.completed || 0} color="bg-emerald-500" sub={`${stats?.percentage || 0}% score`} delay="stagger-2" />
            <StatCard icon={Clock} label="In Progress" value={stats?.inProgress || 0} color="bg-blue-500" delay="stagger-3" />
            <StatCard icon={AlertTriangle} label="Pending" value={stats?.pending || 0} color="bg-amber-500" delay="stagger-4" />
            <StatCard icon={AlertTriangle} label="Overdue" value={stats?.overdue || 0} color="bg-red-500" sub={stats?.expiringSoon ? `+${stats.expiringSoon} expiring` : undefined} delay="stagger-5" />
          </>
        )}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compliance Score + Quick Actions */}
        <div className="space-y-4">
          {/* Score card */}
          <div className="card p-6 animate-fade-in-up stagger-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-4">Compliance Score</p>
            <div className="flex items-center gap-6">
              {loading ? (
                <div className="skeleton w-32 h-32 rounded-full" />
              ) : (
                <ComplianceScore percentage={stats?.percentage || 0} />
              )}
              <div className="space-y-3 flex-1">
                {[
                  { label: 'Completed', value: stats?.completed || 0, color: 'bg-emerald-500' },
                  { label: 'In Progress', value: stats?.inProgress || 0, color: 'bg-blue-500' },
                  { label: 'Pending', value: stats?.pending || 0, color: 'bg-amber-500' },
                  { label: 'Overdue', value: stats?.overdue || 0, color: 'bg-red-500' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${item.color} flex-shrink-0`} />
                    <span className="text-xs text-gray-500 dark:text-slate-400 flex-1">{item.label}</span>
                    <span className="text-xs font-bold text-gray-900 dark:text-slate-100">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            {stats && stats.total > 0 && (
              <div className="mt-4">
                <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1.5">
                  <div
                    className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-1.5 rounded-full transition-all duration-1000"
                    style={{ width: `${stats.percentage}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1.5 text-xs text-gray-400 dark:text-slate-500">
                  <span>{stats.completed} done</span>
                  <span>{stats.total - stats.completed} remaining</span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="card p-5 animate-fade-in-up stagger-2">
            <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-4">Quick Actions</p>
            <div className="grid grid-cols-2 gap-3">
              <QuickAction icon={Plus} label="Add Compliance" to="/compliance" color="bg-indigo-500" />
              <QuickAction icon={Upload} label="Upload Document" to="/documents" color="bg-emerald-500" />
              <QuickAction icon={BarChart3} label="Generate Report" to="/reports" color="bg-violet-500" />
              <QuickAction icon={Bot} label="Ask AI" to="/ai-assistant" color="bg-amber-500" />
            </div>
          </div>
        </div>

        {/* Upcoming Deadlines Timeline */}
        <div className="card p-5 animate-fade-in-up stagger-2">
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">Upcoming Deadlines</p>
            <Link to="/compliance" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="skeleton w-2.5 h-2.5 rounded-full mt-1.5" />
                  <div className="flex-1 space-y-1.5">
                    <div className="skeleton h-3.5 w-3/4" />
                    <div className="skeleton h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentCompliances.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center mb-3">
                <CheckSquare size={22} className="text-emerald-500" />
              </div>
              <p className="text-sm font-medium text-gray-700 dark:text-slate-300">All caught up!</p>
              <p className="text-xs text-gray-400 dark:text-slate-500 mt-1">No pending compliances</p>
            </div>
          ) : (
            <div className="space-y-0">
              {recentCompliances.map((c, i) => (
                <div key={c._id} className="timeline-item">
                  <div className={`timeline-dot ${getDeadlineColor(c.dueDate)}`} />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate leading-tight">{c.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-400 dark:text-slate-500 capitalize">{c.category?.replace('_', ' ')}</span>
                        {c.dueDate && (
                          <>
                            <span className="text-gray-300 dark:text-slate-600">·</span>
                            <span className={`text-xs font-medium ${
                              differenceInDays(new Date(c.dueDate), new Date()) < 0 ? 'text-red-500' :
                              differenceInDays(new Date(c.dueDate), new Date()) <= 7 ? 'text-amber-500' : 'text-gray-400 dark:text-slate-500'
                            }`}>
                              {getDeadlineDays(c.dueDate)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex-shrink-0">{priorityBadge(c.priority)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Expiring Documents + AI Card */}
        <div className="space-y-4">
          {/* Expiring Documents */}
          <div className="card p-5 animate-fade-in-up stagger-3">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">Expiring Documents</p>
              <Link to="/documents" className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium flex items-center gap-1">
                View all <ArrowRight size={12} />
              </Link>
            </div>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex gap-3 items-center">
                    <div className="skeleton w-8 h-8 rounded-lg" />
                    <div className="flex-1 space-y-1.5">
                      <div className="skeleton h-3.5 w-3/4" />
                      <div className="skeleton h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : expiringDocs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl flex items-center justify-center mb-2">
                  <FileText size={18} className="text-emerald-500" />
                </div>
                <p className="text-xs font-medium text-gray-600 dark:text-slate-400">No documents expiring soon</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {expiringDocs.slice(0, 4).map(doc => {
                  const days = doc.expiryDate ? differenceInDays(new Date(doc.expiryDate), new Date()) : null;
                  return (
                    <div key={doc._id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                      <div className="w-8 h-8 bg-indigo-50 dark:bg-indigo-500/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FileText size={14} className="text-indigo-600 dark:text-indigo-400" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate">{doc.title}</p>
                        <p className="text-xs text-gray-400 dark:text-slate-500 capitalize">{doc.category.replace(/_/g, ' ')}</p>
                      </div>
                      {days !== null && (
                        <span className={`text-xs font-bold flex-shrink-0 ${days < 0 ? 'text-red-500' : days <= 7 ? 'text-amber-500' : 'text-gray-400'}`}>
                          {days < 0 ? 'Expired' : days === 0 ? 'Today' : `${days}d`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* AI Assistant CTA */}
          <div className="card p-5 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/10 border-indigo-100 dark:border-indigo-500/20 animate-fade-in-up stagger-4">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-500/30">
                <Bot size={18} className="text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-slate-100">AI Compliance Assistant</p>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">Get instant answers to compliance questions</p>
              </div>
            </div>
            <div className="space-y-2 mb-4">
              {['What GST filings are due?', 'Explain EPF registration', 'Trade license renewal steps'].map(q => (
                <Link
                  key={q}
                  to={`/ai-assistant`}
                  className="flex items-center gap-2 text-xs text-indigo-700 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 transition-colors"
                >
                  <Zap size={10} className="flex-shrink-0" />
                  {q}
                </Link>
              ))}
            </div>
            <Link
              to="/ai-assistant"
              className="btn-primary w-full justify-center flex items-center gap-2 text-xs py-2"
            >
              <Bot size={13} /> Ask AI Assistant
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
