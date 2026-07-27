import React, { useEffect, useState, useCallback } from 'react';
import {
  CheckSquare, FileText, AlertTriangle, Clock, TrendingUp,
  Plus, Upload, BarChart3, Bot, ArrowRight,
  Zap, Activity, Target, RefreshCw
} from 'lucide-react';
import { complianceService, documentService, journeyService } from '../services';
import type { ComplianceStats, Compliance, Document } from '../types';
import { priorityBadge } from '../components/ui/Badge';
import { format, differenceInDays } from 'date-fns';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';

const getRiskLevel = (score: number) => {
  if (score >= 80) return { label: 'Low Risk',    color: 'var(--success-text)',  bg: 'var(--success-bg)',  dot: 'var(--success)' };
  if (score >= 50) return { label: 'Medium Risk', color: 'var(--warning-text)',  bg: 'var(--warning-bg)',  dot: 'var(--warning)' };
  return             { label: 'High Risk',   color: 'var(--danger-text)',   bg: 'var(--danger-bg)',   dot: 'var(--danger)' };
};

const ComplianceScore = ({ percentage }: { percentage: number }) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const color = percentage >= 80 ? 'var(--success)' : percentage >= 50 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="128" height="128" className="-rotate-90">
        <circle cx="64" cy="64" r={radius} fill="none" stroke="var(--bg-tertiary)" strokeWidth="8" />
        <circle cx="64" cy="64" r={radius} fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{percentage}%</span>
        <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>Score</span>
      </div>
    </div>
  );
};

const STAT_COLORS = [
  { bg: '#6366F1', shadow: 'rgba(99,102,241,0.35)' },
  { bg: '#10B981', shadow: 'rgba(16,185,129,0.35)' },
  { bg: '#3B82F6', shadow: 'rgba(59,130,246,0.35)' },
  { bg: '#F59E0B', shadow: 'rgba(245,158,11,0.35)' },
  { bg: '#EF4444', shadow: 'rgba(239,68,68,0.35)' },
];

const StatCard = ({ icon: Icon, label, value, colorIdx, sub, delay = '' }: any) => {
  const c = STAT_COLORS[colorIdx] || STAT_COLORS[0];
  return (
    <div className={`stat-card animate-fade-in-up ${delay}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>{label}</p>
          <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
          {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>{sub}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: c.bg, boxShadow: `0 4px 12px ${c.shadow}` }}>
          <Icon size={18} style={{ color: '#fff' }} />
        </div>
      </div>
    </div>
  );
};

const QuickAction = ({ icon: Icon, label, to, bg, shadow }: any) => {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate(to)} className="quick-action group">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
        style={{ backgroundColor: bg, boxShadow: `0 4px 10px ${shadow}` }}>
        <Icon size={18} style={{ color: '#fff' }} />
      </div>
      <span className="text-xs font-semibold text-center leading-tight" style={{ color: 'var(--text-primary)' }}>{label}</span>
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
  const { t } = useLang();
  const location = useLocation();
  const navigate = useNavigate();
  const [stats, setStats] = useState<ComplianceStats | null>(null);
  const [recentCompliances, setRecentCompliances] = useState<Compliance[]>([]);
  const [expiringDocs, setExpiringDocs] = useState<Document[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const fetchAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setRefreshing(true);
    try {
      const [statsRes, compliancesRes, docsRes, journeyRes] = await Promise.all([
        complianceService.getStats(),
        complianceService.getAll({ limit: 6, status: 'pending' }),
        documentService.getExpiring(),
        journeyService.getJourney(),
      ]);
      setStats(statsRes.data.stats);
      setRecentCompliances(compliancesRes.data.compliances);
      setExpiringDocs(docsRes.data.documents);
      setRecommendations(journeyRes.data.recommendations || []);
    } catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [location.key, fetchAll]);

  const risk = getRiskLevel(stats?.percentage || 0);

  const getDeadlineDays = (dueDate?: string) => {
    if (!dueDate) return null;
    const days = differenceInDays(new Date(dueDate), new Date());
    if (days < 0) return `${Math.abs(days)}d overdue`;
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `${days}d left`;
  };

  const getDeadlineDotColor = (dueDate?: string) => {
    if (!dueDate) return 'var(--text-tertiary)';
    const days = differenceInDays(new Date(dueDate), new Date());
    if (days < 0) return 'var(--danger)';
    if (days <= 7) return '#F87171';
    if (days <= 30) return 'var(--warning)';
    return 'var(--success)';
  };

  const getDeadlineDaysColor = (dueDate?: string) => {
    if (!dueDate) return 'var(--text-tertiary)';
    const days = differenceInDays(new Date(dueDate), new Date());
    if (days < 0) return 'var(--danger-text)';
    if (days <= 7) return 'var(--warning-text)';
    return 'var(--text-tertiary)';
  };

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-start justify-between animate-fade-in-up">
        <div>
          <h1 className="page-title">{greeting}, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="page-subtitle">Here's your compliance overview for {format(new Date(), 'EEEE, dd MMMM yyyy')}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => fetchAll(true)} title="Refresh"
            className={`p-2 rounded-xl transition-colors ${refreshing ? 'animate-spin' : ''}`}
            style={{ color: 'var(--text-tertiary)' }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
            <RefreshCw size={15} />
          </button>
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl"
            style={{ backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)' }}>
            <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'var(--success)' }} />
            <span className="text-xs font-semibold" style={{ color: 'var(--success-text)' }}>System Active</span>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />) : (
          <>
            <StatCard icon={CheckSquare} label={t('totalCompliances')} value={stats?.total || 0} colorIdx={0} delay="stagger-1" />
            <StatCard icon={TrendingUp}  label={t('completed')}        value={stats?.completed || 0} colorIdx={1} sub={`${stats?.percentage || 0}% score`} delay="stagger-2" />
            <StatCard icon={Clock}       label={t('inProgress')}       value={stats?.inProgress || 0} colorIdx={2} delay="stagger-3" />
            <StatCard icon={AlertTriangle} label={t('pending')}        value={stats?.pending || 0} colorIdx={3} delay="stagger-4" />
            <StatCard icon={AlertTriangle} label={t('overdue')}        value={stats?.overdue || 0} colorIdx={4} sub={stats?.expiringSoon ? `+${stats.expiringSoon} expiring` : undefined} delay="stagger-5" />
          </>
        )}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Col 1: Score + Actions */}
        <div className="space-y-4">
          {/* Score card */}
          <div className="card p-6 animate-fade-in-up stagger-1">
            <p className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>{t('complianceScore')}</p>
            <div className="flex items-center gap-5">
              {loading ? <div className="skeleton w-32 h-32 rounded-full" /> : <ComplianceScore percentage={stats?.percentage || 0} />}
              <div className="space-y-2.5 flex-1">
                {[
                  { label: t('completed'),  value: stats?.completed  || 0, color: 'var(--success)' },
                  { label: t('inProgress'), value: stats?.inProgress || 0, color: 'var(--info)' },
                  { label: t('pending'),    value: stats?.pending    || 0, color: 'var(--warning)' },
                  { label: t('overdue'),    value: stats?.overdue    || 0, color: 'var(--danger)' },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-xs flex-1" style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                    <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            {stats && stats.total > 0 && (
              <div className="mt-4">
                <div className="w-full rounded-full h-1.5 overflow-hidden" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                  <div className="h-1.5 rounded-full transition-all duration-1000"
                    style={{ width: `${stats.percentage}%`, background: 'linear-gradient(90deg, var(--primary), var(--success))' }} />
                </div>
                <div className="flex justify-between mt-1.5 text-xs" style={{ color: 'var(--text-tertiary)' }}>
                  <span>{stats.completed} done</span>
                  <span>{stats.total - stats.completed} remaining</span>
                </div>
              </div>
            )}
          </div>

          {/* Risk + Quick Actions */}
          <div className="card p-5 animate-fade-in-up stagger-2 space-y-4">
            {!loading && stats && (
              <div className="flex items-center gap-3 p-3 rounded-xl"
                style={{ backgroundColor: risk.bg }}>
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: risk.dot }} />
                <div className="flex-1">
                  <p className="text-xs font-bold" style={{ color: risk.color }}>{risk.label}</p>
                  <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                    {stats.overdue > 0 ? `${stats.overdue} overdue item${stats.overdue > 1 ? 's' : ''} need attention` : 'Compliance health is good'}
                  </p>
                </div>
                <Activity size={16} style={{ color: risk.color }} />
              </div>
            )}
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Quick Actions</p>
            <div className="grid grid-cols-2 gap-3">
              <QuickAction icon={Plus}     label="Add Compliance"   to="/compliance"   bg="#6366F1" shadow="rgba(99,102,241,0.3)" />
              <QuickAction icon={Upload}   label="Upload Document"  to="/documents"    bg="#10B981" shadow="rgba(16,185,129,0.3)" />
              <QuickAction icon={BarChart3} label="Generate Report" to="/reports"      bg="#8B5CF6" shadow="rgba(139,92,246,0.3)" />
              <QuickAction icon={Bot}      label="Ask AI"           to="/ai-assistant" bg="#F59E0B" shadow="rgba(245,158,11,0.3)" />
            </div>
          </div>
        </div>

        {/* Col 2: Upcoming Deadlines */}
        <div className="card p-5 animate-fade-in-up stagger-2">
          <div className="flex items-center justify-between mb-5">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Upcoming Deadlines</p>
            <Link to="/compliance" className="text-xs font-medium flex items-center gap-1 hover:underline"
              style={{ color: 'var(--primary-text)' }}>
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
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
                style={{ backgroundColor: 'var(--success-bg)' }}>
                <CheckSquare size={22} style={{ color: 'var(--success)' }} />
              </div>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>All caught up!</p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>No pending compliances</p>
            </div>
          ) : (
            <div className="space-y-0">
              {recentCompliances.map(c => (
                <div key={c._id} className="timeline-item">
                  <div className="timeline-dot" style={{ backgroundColor: getDeadlineDotColor(c.dueDate) }} />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate leading-tight" style={{ color: 'var(--text-primary)' }}>{c.title}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs capitalize" style={{ color: 'var(--text-tertiary)' }}>{c.category?.replace('_', ' ')}</span>
                        {c.dueDate && (
                          <>
                            <span style={{ color: 'var(--border-strong)' }}>·</span>
                            <span className="text-xs font-medium" style={{ color: getDeadlineDaysColor(c.dueDate) }}>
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

        {/* Col 3: Expiring Docs + Recommendations + AI CTA */}
        <div className="space-y-4">
          {/* Expiring Documents */}
          <div className="card p-5 animate-fade-in-up stagger-3">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Expiring Documents</p>
              <Link to="/documents" className="text-xs font-medium flex items-center gap-1 hover:underline"
                style={{ color: 'var(--primary-text)' }}>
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
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2"
                  style={{ backgroundColor: 'var(--success-bg)' }}>
                  <FileText size={18} style={{ color: 'var(--success)' }} />
                </div>
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>No documents expiring soon</p>
              </div>
            ) : (
              <div className="space-y-2">
                {expiringDocs.slice(0, 4).map(doc => {
                  const days = doc.expiryDate ? differenceInDays(new Date(doc.expiryDate), new Date()) : null;
                  const daysColor = days === null ? 'var(--text-tertiary)' : days < 0 ? 'var(--danger-text)' : days <= 7 ? 'var(--warning-text)' : 'var(--text-tertiary)';
                  return (
                    <div key={doc._id} className="flex items-center gap-3 p-2.5 rounded-xl transition-colors"
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: 'var(--primary-subtle)' }}>
                        <FileText size={14} style={{ color: 'var(--primary-text)' }} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{doc.title}</p>
                        <p className="text-xs capitalize" style={{ color: 'var(--text-tertiary)' }}>{doc.category.replace(/_/g, ' ')}</p>
                      </div>
                      {days !== null && (
                        <span className="text-xs font-bold flex-shrink-0" style={{ color: daysColor }}>
                          {days < 0 ? 'Expired' : days === 0 ? 'Today' : `${days}d`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Smart Recommendations */}
          {recommendations.length > 0 && (
            <div className="card p-5 animate-fade-in-up stagger-3">
              <div className="flex items-center gap-2 mb-3">
                <Target size={14} style={{ color: 'var(--primary-text)' }} />
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{t('smartRecommendations')}</p>
              </div>
              <div className="space-y-2">
                {recommendations.map(r => (
                  <div key={r._id} className="flex items-center gap-3 p-2.5 rounded-xl"
                    style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0" style={{
                      backgroundColor: r.status === 'overdue' ? 'var(--danger)' : r.status === 'in_progress' ? 'var(--warning)' : 'var(--info)'
                    }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{r.title}</p>
                      <p className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>{r.action} · {r.estimatedTime}</p>
                    </div>
                    <button onClick={() => navigate('/journey')}
                      className="text-[10px] font-semibold hover:underline flex-shrink-0"
                      style={{ color: 'var(--primary-text)' }}>
                      Go <ArrowRight size={9} className="inline" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI CTA */}
          <div className="card p-5 animate-fade-in-up stagger-4"
            style={{ background: 'linear-gradient(135deg, var(--primary-subtle) 0%, rgba(139,92,246,0.08) 100%)', borderColor: 'rgba(99,102,241,0.2)' }}>
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ boxShadow: '0 4px 12px rgba(99,102,241,0.35)' }}>
                <Bot size={18} style={{ color: '#fff' }} />
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>AI Compliance Assistant</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Get instant answers to compliance questions</p>
              </div>
            </div>
            <div className="space-y-2 mb-4">
              {['What GST filings are due?', 'Explain EPF registration', 'Trade license renewal steps'].map(q => (
                <Link key={q} to="/ai-assistant" className="flex items-center gap-2 text-xs transition-colors hover:underline"
                  style={{ color: 'var(--primary-text)' }}>
                  <Zap size={10} className="flex-shrink-0" />{q}
                </Link>
              ))}
            </div>
            <Link to="/ai-assistant" className="btn-primary w-full justify-center flex items-center gap-2 text-xs py-2">
              <Bot size={13} /> Ask AI Assistant
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
