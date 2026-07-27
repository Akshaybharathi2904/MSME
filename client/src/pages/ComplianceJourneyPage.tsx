import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2, Clock, AlertTriangle, ChevronRight,
  FileCheck, Zap, Target, ArrowRight, RefreshCw,
  Shield
} from 'lucide-react';
import { journeyService } from '../services';
import { useLang } from '../context/LanguageContext';
import toast from 'react-hot-toast';

interface JourneyItem {
  _id: string;
  title: string;
  category: string;
  status: string;
  priority: string;
  dueDate?: string;
  governingBody?: string;
  filingLink?: string;
  steps: { key: string; label: string }[];
  currentStep: number;
  hasDocument: boolean;
}

interface JourneyData {
  profileComplete: boolean;
  journeyItems: JourneyItem[];
  nextTask?: JourneyItem;
  recommendations: { _id: string; title: string; status: string; priority: string; action: string; estimatedTime: string }[];
  stats: { total: number; completed: number; inProgress: number; pending: number; overdue: number };
}

const PRIORITY_COLOR: Record<string, string> = {
  critical: 'text-red-600 bg-red-50 dark:bg-red-500/10 dark:text-red-400',
  high: 'text-orange-600 bg-orange-50 dark:bg-orange-500/10 dark:text-orange-400',
  medium: 'text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400',
  low: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400',
};

const StepIndicator = ({ steps, currentStep, t }: { steps: { key: string; label: string }[]; currentStep: number; t: (k: any) => string }) => (
  <div className="flex items-center gap-0 mt-3 overflow-x-auto pb-1">
    {steps.map((step, i) => {
      const done = i < currentStep;
      const active = i === currentStep;
      return (
        <React.Fragment key={step.key}>
          <div className="flex flex-col items-center flex-shrink-0">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-all ${
              done ? 'bg-emerald-500 border-emerald-500 text-white' :
              active ? 'bg-amber-400 border-amber-400 text-white animate-pulse' :
              'bg-gray-100 dark:bg-slate-700 border-gray-300 dark:border-slate-600 text-gray-400'
            }`}>
              {done ? '✓' : i + 1}
            </div>
            <p className={`text-[9px] mt-1 text-center max-w-[56px] leading-tight font-medium ${
              done ? 'text-emerald-600 dark:text-emerald-400' :
              active ? 'text-amber-600 dark:text-amber-400' :
              'text-gray-400 dark:text-slate-500'
            }`}>
              {(t as any)(`step_${step.key}`) || step.label}
            </p>
          </div>
          {i < steps.length - 1 && (
            <div className={`h-0.5 w-6 flex-shrink-0 mb-4 transition-all ${done ? 'bg-emerald-400' : 'bg-gray-200 dark:bg-slate-700'}`} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

export const ComplianceJourneyPage = () => {
  const { t } = useLang();
  const navigate = useNavigate();
  const [data, setData] = useState<JourneyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  const fetchJourney = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await journeyService.getJourney();
      setData(res);
    } catch {
      toast.error('Failed to load journey');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchJourney(); }, [fetchJourney]);

  const handleAction = async (item: JourneyItem) => {
    if (!item.hasDocument) {
      navigate('/documents');
    } else if (item.status === 'in_progress') {
      navigate('/compliance');
    } else {
      navigate('/compliance');
    }
  };

  const filtered = data?.journeyItems.filter(j =>
    filter === 'all' ? true : j.status === filter
  ) || [];

  if (loading) return (
    <div className="space-y-4 max-w-5xl">
      <div className="skeleton h-8 w-48" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-20 rounded-xl" />)}
      </div>
      {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-40 rounded-xl" />)}
    </div>
  );

  const stats = data?.stats;

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">{t('complianceJourney')}</h1>
          <p className="page-subtitle">{t('journeySubtitle')}</p>
        </div>
        <button onClick={fetchJourney} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors text-gray-400">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: t('totalCompliances'), value: stats?.total, color: 'text-indigo-600', bg: 'bg-indigo-50 dark:bg-indigo-500/10' },
          { label: t('completed'), value: stats?.completed, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
          { label: t('inProgress'), value: stats?.inProgress, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-500/10' },
          { label: t('pending'), value: stats?.pending, color: 'text-blue-600', bg: 'bg-blue-50 dark:bg-blue-500/10' },
          { label: t('overdue'), value: stats?.overdue, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-500/10' },
        ].map(s => (
          <div key={s.label} className={`card p-3 text-center ${s.bg}`}>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value ?? 0}</p>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Today's Next Task */}
      {data?.nextTask && (
        <div className="card p-4 border-l-4 border-amber-400 bg-amber-50/50 dark:bg-amber-500/5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-amber-100 dark:bg-amber-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Target size={17} className="text-amber-600 dark:text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-0.5">{t('todayTask')}</p>
              <p className="text-sm font-bold text-gray-900 dark:text-slate-100">{data.nextTask.title}</p>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                {data.nextTask.hasDocument ? 'Document uploaded — verify to complete' : 'Upload required document to proceed'}
              </p>
            </div>
            <button
              onClick={() => handleAction(data.nextTask!)}
              className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5 flex-shrink-0"
            >
              {data.nextTask.hasDocument ? 'Verify' : 'Upload'} <ArrowRight size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Recommendations */}
      {data?.recommendations && data.recommendations.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Zap size={15} className="text-indigo-500" />
            <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{t('smartRecommendations')}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {data.recommendations.map(r => (
              <div key={r._id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-700/60">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-800 dark:text-slate-200 truncate">{r.title}</p>
                  <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5">{r.action} · {r.estimatedTime}</p>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${PRIORITY_COLOR[r.priority]}`}>
                  {r.priority}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'in_progress', 'completed', 'overdue'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filter === f
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-400 border border-gray-200 dark:border-slate-700 hover:border-indigo-300'
            }`}
          >
            {f === 'all' ? 'All' : f === 'in_progress' ? t('inProgress') : t(`status${f.charAt(0).toUpperCase() + f.slice(1)}` as any)}
            {f !== 'all' && (
              <span className="ml-1.5 opacity-70">
                {f === 'pending' ? stats?.pending : f === 'in_progress' ? stats?.inProgress : f === 'completed' ? stats?.completed : stats?.overdue}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Journey Items */}
      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <CheckCircle2 size={40} className="text-emerald-400 mb-3" />
          <p className="text-base font-semibold text-gray-700 dark:text-slate-300">{t('allCompleted')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(item => (
            <div key={item._id} className={`card p-4 transition-all hover:shadow-md ${
              item.status === 'overdue' ? 'border-l-4 border-red-400' :
              item.status === 'in_progress' ? 'border-l-4 border-amber-400' :
              item.status === 'completed' ? 'border-l-4 border-emerald-400' : ''
            }`}>
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  item.status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-500/10' :
                  item.status === 'overdue' ? 'bg-red-50 dark:bg-red-500/10' :
                  item.status === 'in_progress' ? 'bg-amber-50 dark:bg-amber-500/10' :
                  'bg-indigo-50 dark:bg-indigo-500/10'
                }`}>
                  {item.status === 'completed' ? <CheckCircle2 size={17} className="text-emerald-500" /> :
                   item.status === 'overdue' ? <AlertTriangle size={17} className="text-red-500" /> :
                   item.status === 'in_progress' ? <Clock size={17} className="text-amber-500" /> :
                   <Shield size={17} className="text-indigo-500" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{item.title}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${PRIORITY_COLOR[item.priority]}`}>
                      {item.priority}
                    </span>
                    {item.hasDocument && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center gap-1">
                        <FileCheck size={9} /> Doc uploaded
                      </span>
                    )}
                  </div>

                  {item.governingBody && (
                    <p className="text-xs text-gray-400 dark:text-slate-500 mt-0.5">{item.governingBody}</p>
                  )}

                  {item.dueDate && (
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                      Due: {new Date(item.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  )}

                  {/* Step indicator */}
                  <StepIndicator steps={item.steps} currentStep={item.currentStep} t={t} />
                </div>

                <div className="flex flex-col gap-2 flex-shrink-0">
                  {item.status !== 'completed' && (
                    <button
                      onClick={() => handleAction(item)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 px-3 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-colors border border-indigo-200 dark:border-indigo-500/30"
                    >
                      {item.hasDocument ? 'Verify' : 'Upload'} <ChevronRight size={12} />
                    </button>
                  )}
                  {item.filingLink && (
                    <a
                      href={item.filingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 dark:text-slate-400 hover:text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      Portal <ChevronRight size={12} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
