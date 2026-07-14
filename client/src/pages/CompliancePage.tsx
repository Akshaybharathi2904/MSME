import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus, Search, Edit2, Trash2, Eye, CheckCircle, Clock,
  AlertTriangle, Filter, X, Calendar, Tag, ChevronDown
} from 'lucide-react';
import { complianceService } from '../services';
import type { Compliance } from '../types';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge, statusBadge, priorityBadge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';

const EMPTY_FORM = {
  title: '', description: '', category: '', status: 'pending',
  priority: 'medium', dueDate: '', renewalDate: '', notes: ''
};

const CATEGORIES = [
  { value: 'tax', label: 'Tax' }, { value: 'labor', label: 'Labor' },
  { value: 'environmental', label: 'Environmental' }, { value: 'food_safety', label: 'Food Safety' },
  { value: 'fire_safety', label: 'Fire Safety' }, { value: 'trade', label: 'Trade' },
  { value: 'factory', label: 'Factory' }, { value: 'professional', label: 'Professional' },
  { value: 'other', label: 'Other' },
];

const STATUS_TABS = [
  { value: '', label: 'All', icon: null },
  { value: 'pending', label: 'Pending', icon: Clock },
  { value: 'in_progress', label: 'In Progress', icon: AlertTriangle },
  { value: 'completed', label: 'Completed', icon: CheckCircle },
  { value: 'overdue', label: 'Overdue', icon: AlertTriangle },
];

const categoryColors: Record<string, string> = {
  tax: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400',
  labor: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400',
  environmental: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400',
  food_safety: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400',
  fire_safety: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400',
  trade: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400',
  factory: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-400',
  professional: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400',
  other: 'bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-400',
};

const ComplianceCard = ({ c, onEdit, onDelete, onMarkComplete, onView }: {
  c: Compliance;
  onEdit: () => void;
  onDelete: () => void;
  onMarkComplete: () => void;
  onView: () => void;
}) => {
  const days = c.dueDate ? differenceInDays(new Date(c.dueDate), new Date()) : null;
  const isOverdue = days !== null && days < 0;
  const isUrgent = days !== null && days >= 0 && days <= 7;

  return (
    <div className={`card-hover p-5 group ${isOverdue ? 'border-red-200 dark:border-red-500/30' : isUrgent ? 'border-amber-200 dark:border-amber-500/30' : ''}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${
            c.status === 'completed' ? 'bg-emerald-500' :
            c.status === 'overdue' ? 'bg-red-500' :
            c.status === 'in_progress' ? 'bg-blue-500' : 'bg-amber-500'
          }`} />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-slate-100 leading-tight">{c.title}</h3>
            {c.description && (
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 line-clamp-2">{c.description}</p>
            )}
          </div>
        </div>
        <div className="flex-shrink-0">{statusBadge(c.status)}</div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        {c.category && (
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${categoryColors[c.category] || categoryColors.other}`}>
            <Tag size={9} />
            {c.category.replace('_', ' ')}
          </span>
        )}
        {priorityBadge(c.priority)}
        {c.dueDate && (
          <span className={`inline-flex items-center gap-1 text-xs font-medium ${
            isOverdue ? 'text-red-600 dark:text-red-400' :
            isUrgent ? 'text-amber-600 dark:text-amber-400' :
            'text-gray-500 dark:text-slate-400'
          }`}>
            <Calendar size={10} />
            {isOverdue ? `${Math.abs(days!)}d overdue` : days === 0 ? 'Due today' : `Due ${format(new Date(c.dueDate), 'dd MMM')}`}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-700/60">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {c.status !== 'completed' && (
            <button
              onClick={onMarkComplete}
              className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <CheckCircle size={13} /> Mark Done
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <button onClick={onView} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300 transition-colors">
            <Eye size={14} />
          </button>
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            <Edit2 size={14} />
          </button>
          <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export const CompliancePage = () => {
  const [compliances, setCompliances] = useState<Compliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [viewModal, setViewModal] = useState(false);
  const [selected, setSelected] = useState<Compliance | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetchCompliances = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await complianceService.getAll({ page, limit: 12, search, status: statusFilter, category: categoryFilter });
      setCompliances(data.compliances);
      setTotal(data.total);
      setPages(data.pages);
    } catch { toast.error('Failed to load compliances'); }
    finally { setLoading(false); }
  }, [page, search, statusFilter, categoryFilter]);

  useEffect(() => { fetchCompliances(); }, [fetchCompliances]);

  const openCreate = () => { setSelected(null); setForm(EMPTY_FORM); setModalOpen(true); };
  const openEdit = (c: Compliance) => {
    setSelected(c);
    setForm({
      title: c.title, description: c.description || '', category: c.category || '',
      status: c.status, priority: c.priority,
      dueDate: c.dueDate ? c.dueDate.split('T')[0] : '',
      renewalDate: c.renewalDate ? c.renewalDate.split('T')[0] : '',
      notes: c.notes || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (selected) {
        await complianceService.update(selected._id, form);
        toast.success('Updated successfully');
      } else {
        await complianceService.create(form);
        toast.success('Compliance created');
      }
      setModalOpen(false);
      fetchCompliances();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this compliance?')) return;
    try {
      await complianceService.delete(id);
      toast.success('Deleted');
      fetchCompliances();
    } catch { toast.error('Failed to delete'); }
  };

  const handleMarkComplete = async (c: Compliance) => {
    try {
      await complianceService.update(c._id, { status: 'completed' });
      toast.success('Marked as completed');
      fetchCompliances();
    } catch { toast.error('Failed to update'); }
  };

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [field]: e.target.value }));

  const statusCounts = {
    '': total,
    pending: compliances.filter(c => c.status === 'pending').length,
    in_progress: compliances.filter(c => c.status === 'in_progress').length,
    completed: compliances.filter(c => c.status === 'completed').length,
    overdue: compliances.filter(c => c.status === 'overdue').length,
  };

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Compliance Checklist</h1>
          <p className="page-subtitle">{total} total compliance requirements</p>
        </div>
        <Button onClick={openCreate} icon={<Plus size={15} />}>Add Compliance</Button>
      </div>

      {/* Status tabs */}
      <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-slate-800/80 rounded-xl w-fit overflow-x-auto">
        {STATUS_TABS.map(({ value, label }) => (
          <button
            key={value}
            onClick={() => { setStatusFilter(value); setPage(1); }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
              statusFilter === value
                ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 shadow-sm'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search + filter bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-10"
            placeholder="Search compliances..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select
          className="input sm:w-44"
          value={categoryFilter}
          onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}
        >
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        {(search || categoryFilter) && (
          <button
            onClick={() => { setSearch(''); setCategoryFilter(''); setPage(1); }}
            className="btn-secondary flex items-center gap-2"
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Cards grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-1/2" />
              <div className="flex gap-2 mt-2">
                <div className="skeleton h-5 w-16 rounded-full" />
                <div className="skeleton h-5 w-14 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : compliances.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-4">
            <CheckCircle size={28} className="text-indigo-400" />
          </div>
          <p className="text-base font-semibold text-gray-700 dark:text-slate-300">No compliances found</p>
          <p className="text-sm text-gray-400 dark:text-slate-500 mt-1 mb-5">
            {search || statusFilter || categoryFilter ? 'Try adjusting your filters' : 'Add your first compliance requirement'}
          </p>
          <Button onClick={openCreate} icon={<Plus size={15} />}>Add Compliance</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {compliances.map(c => (
              <ComplianceCard
                key={c._id}
                c={c}
                onEdit={() => openEdit(c)}
                onDelete={() => handleDelete(c._id)}
                onMarkComplete={() => handleMarkComplete(c)}
                onView={() => { setSelected(c); setViewModal(true); }}
              />
            ))}
          </div>
          {pages > 1 && (
            <div className="card px-5 py-3">
              <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={selected ? 'Edit Compliance' : 'Add Compliance'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Title *" value={form.title} onChange={set('title')} required placeholder="e.g. GST Filing Q1" />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Category" value={form.category} onChange={set('category')} options={CATEGORIES} />
            <Select label="Status" value={form.status} onChange={set('status')} options={[
              { value: 'pending', label: 'Pending' }, { value: 'in_progress', label: 'In Progress' },
              { value: 'completed', label: 'Completed' }, { value: 'overdue', label: 'Overdue' },
              { value: 'not_applicable', label: 'Not Applicable' },
            ]} />
            <Select label="Priority" value={form.priority} onChange={set('priority')} options={[
              { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' }, { value: 'critical', label: 'Critical' },
            ]} />
            <Input label="Due Date" type="date" value={form.dueDate} onChange={set('dueDate')} />
            <Input label="Renewal Date" type="date" value={form.renewalDate} onChange={set('renewalDate')} />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={2} value={form.description} onChange={set('description')} placeholder="Brief description..." />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={set('notes')} placeholder="Additional notes..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{selected ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={viewModal} onClose={() => setViewModal(false)} title="Compliance Details">
        {selected && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className={`w-3 h-3 rounded-full mt-1.5 flex-shrink-0 ${
                selected.status === 'completed' ? 'bg-emerald-500' :
                selected.status === 'overdue' ? 'bg-red-500' : 'bg-amber-500'
              }`} />
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-slate-100">{selected.title}</h3>
                {selected.description && <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">{selected.description}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">Status</p>
                {statusBadge(selected.status)}
              </div>
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">Priority</p>
                {priorityBadge(selected.priority)}
              </div>
              {selected.dueDate && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                  <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">Due Date</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{format(new Date(selected.dueDate), 'dd MMM yyyy')}</p>
                </div>
              )}
              {selected.renewalDate && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                  <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">Renewal Date</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{format(new Date(selected.renewalDate), 'dd MMM yyyy')}</p>
                </div>
              )}
            </div>
            {(selected.governingBody || selected.complianceRule?.governingBody) && (
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl">
                <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">Governing Body</p>
                <p className="text-sm font-medium text-gray-900 dark:text-slate-100">{selected.governingBody || selected.complianceRule?.governingBody}</p>
              </div>
            )}
            {(selected.filingLink || selected.complianceRule?.filingLink) && (
              <a href={selected.filingLink || selected.complianceRule?.filingLink} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline">
                View filing portal →
              </a>
            )}
            {selected.notes && (
              <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-xl border border-amber-100 dark:border-amber-500/20">
                <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mb-1">Notes</p>
                <p className="text-sm text-gray-700 dark:text-slate-300">{selected.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
