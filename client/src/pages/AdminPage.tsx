import React, { useEffect, useState, useCallback } from 'react';
import {
  Users, Shield, BarChart3, Bell, Trash2, Edit2, Plus,
  CheckCircle, XCircle, Search, FileText
} from 'lucide-react';
import { adminService } from '../services';
import type { User, ComplianceRule } from '../types';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

type Tab = 'analytics' | 'users' | 'rules' | 'broadcast';

const tabs: { id: Tab; label: string; icon: any }[] = [
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'rules', label: 'Compliance Rules', icon: Shield },
  { id: 'broadcast', label: 'Broadcast', icon: Bell },
];

export const AdminPage = () => {
  const [tab, setTab] = useState<Tab>('analytics');
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [rules, setRules] = useState<ComplianceRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [userPage, setUserPage] = useState(1);
  const [userTotal, setUserTotal] = useState(0);
  const [userPages, setUserPages] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [ruleModal, setRuleModal] = useState(false);
  const [selectedRule, setSelectedRule] = useState<ComplianceRule | null>(null);
  const [broadcastForm, setBroadcastForm] = useState({ title: '', message: '', type: 'broadcast' });
  const [sending, setSending] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    title: '', description: '', category: 'tax', priority: 'medium',
    frequency: 'annually', governingBody: '', penalty: '', filingLink: ''
  });
  const [saving, setSaving] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try { const { data } = await adminService.getAnalytics(); setAnalytics(data.analytics); }
    catch { toast.error('Failed to load analytics'); }
    finally { setLoading(false); }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminService.getUsers({ page: userPage, limit: 10, search: userSearch });
      setUsers(data.users); setUserTotal(data.total); setUserPages(data.pages);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  }, [userPage, userSearch]);

  const fetchRules = useCallback(async () => {
    setLoading(true);
    try { const { data } = await adminService.getRules(); setRules(data.rules); }
    catch { toast.error('Failed to load rules'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === 'analytics') fetchAnalytics();
    else if (tab === 'users') fetchUsers();
    else if (tab === 'rules') fetchRules();
  }, [tab, fetchAnalytics, fetchUsers, fetchRules]);

  const toggleUserStatus = async (user: User) => {
    try {
      await adminService.updateUser(user._id, { isActive: !user.isActive });
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'}`);
      fetchUsers();
    } catch { toast.error('Failed to update user'); }
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Delete this user?')) return;
    try { await adminService.deleteUser(id); toast.success('User deleted'); fetchUsers(); }
    catch { toast.error('Failed to delete user'); }
  };

  const openRuleModal = (rule?: ComplianceRule) => {
    setSelectedRule(rule || null);
    setRuleForm(rule ? {
      title: rule.title, description: rule.description, category: rule.category,
      priority: rule.priority, frequency: rule.frequency,
      governingBody: rule.governingBody || '', penalty: rule.penalty || '', filingLink: rule.filingLink || ''
    } : { title: '', description: '', category: 'tax', priority: 'medium', frequency: 'annually', governingBody: '', penalty: '', filingLink: '' });
    setRuleModal(true);
  };

  const saveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (selectedRule) { await adminService.updateRule(selectedRule._id, ruleForm); toast.success('Rule updated'); }
      else { await adminService.createRule(ruleForm); toast.success('Rule created'); }
      setRuleModal(false); fetchRules();
    } catch { toast.error('Failed to save rule'); }
    finally { setSaving(false); }
  };

  const deleteRule = async (id: string) => {
    if (!confirm('Delete this rule?')) return;
    try { await adminService.deleteRule(id); toast.success('Rule deleted'); fetchRules(); }
    catch { toast.error('Failed to delete'); }
  };

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await adminService.broadcast(broadcastForm);
      toast.success('Notification broadcast sent to all users');
      setBroadcastForm({ title: '', message: '', type: 'broadcast' });
    } catch { toast.error('Failed to send broadcast'); }
    finally { setSending(false); }
  };

  const setRule = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setRuleForm(p => ({ ...p, [field]: e.target.value }));

  return (
    <div className="space-y-5 max-w-7xl">
      <div>
        <h1 className="page-title">Admin Panel</h1>
        <p className="page-subtitle">Manage users, compliance rules, and platform settings</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-slate-800/80 rounded-xl w-fit overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
              tab === id ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 shadow-sm' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-300'
            }`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Analytics */}
      {tab === 'analytics' && (
        <div className="space-y-5 animate-fade-in-up">
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card p-5"><div className="skeleton h-8 w-16 mb-2" /><div className="skeleton h-4 w-24" /></div>)}
            </div>
          ) : analytics && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Users', value: analytics.totalUsers, icon: Users, color: 'bg-indigo-500' },
                  { label: 'Total Compliances', value: analytics.totalCompliances, icon: CheckCircle, color: 'bg-emerald-500' },
                  { label: 'Total Documents', value: analytics.totalDocuments, icon: FileText, color: 'bg-amber-500' },
                  { label: 'Active Rules', value: analytics.totalRules, icon: Shield, color: 'bg-violet-500' },
                ].map(({ label, value, icon: Icon, color }) => (
                  <div key={label} className="stat-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-xs font-medium text-gray-500 dark:text-slate-400 mb-2">{label}</p>
                        <p className="text-3xl font-bold text-gray-900 dark:text-slate-100">{value}</p>
                      </div>
                      <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center`}>
                        <Icon size={18} className="text-white" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Compliance by status */}
                <div className="card p-5">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-4">Compliance by Status</h3>
                  <div className="space-y-3">
                    {analytics.complianceByStatus?.map((item: any) => {
                      const total = analytics.totalCompliances || 1;
                      const pct = Math.round((item.count / total) * 100);
                      const colors: Record<string, string> = {
                        completed: 'bg-emerald-500', pending: 'bg-amber-500',
                        overdue: 'bg-red-500', in_progress: 'bg-blue-500'
                      };
                      return (
                        <div key={item._id}>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-medium text-gray-700 dark:text-slate-300 capitalize">{item._id?.replace('_', ' ')}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-gray-900 dark:text-slate-100">{item.count}</span>
                              <span className="text-xs text-gray-400">{pct}%</span>
                            </div>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-2">
                            <div className={`${colors[item._id] || 'bg-gray-400'} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Users by role */}
                <div className="card p-5">
                  <h3 className="text-sm font-bold text-gray-900 dark:text-slate-100 mb-4">Users by Role</h3>
                  <div className="space-y-3">
                    {analytics.usersByRole?.map((r: any) => {
                      const pct = Math.round((r.count / (analytics.totalUsers || 1)) * 100);
                      const colors: Record<string, string> = { admin: 'bg-red-500', owner: 'bg-indigo-500', accountant: 'bg-emerald-500' };
                      return (
                        <div key={r._id}>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-medium text-gray-700 dark:text-slate-300 capitalize">{r._id}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-gray-900 dark:text-slate-100">{r.count}</span>
                              <span className="text-xs text-gray-400">{pct}%</span>
                            </div>
                          </div>
                          <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-2">
                            <div className={`${colors[r._id] || 'bg-gray-400'} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="space-y-4 animate-fade-in-up">
          <div className="flex gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input pl-10" placeholder="Search users..." value={userSearch}
                onChange={e => { setUserSearch(e.target.value); setUserPage(1); }} />
            </div>
          </div>
          <div className="card overflow-hidden">
            {loading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-3 items-center">
                    <div className="skeleton w-9 h-9 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <div className="skeleton h-3.5 w-1/3" />
                      <div className="skeleton h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-700/60">
                      {['User', 'Role', 'Joined', 'Status', 'Actions'].map(h => (
                        <th key={h} className={`text-left px-5 py-3.5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : ''} ${['Joined'].includes(h) ? 'hidden lg:table-cell' : ''} ${['Role'].includes(h) ? 'hidden md:table-cell' : ''}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-700/60">
                    {users.map(u => (
                      <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-lg flex items-center justify-center flex-shrink-0">
                              <span className="text-white text-xs font-bold">{u.name?.[0]?.toUpperCase()}</span>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{u.name}</p>
                              <p className="text-xs text-gray-500 dark:text-slate-400">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 hidden md:table-cell">
                          <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'accountant' ? 'info' : 'default'} className="capitalize">{u.role}</Badge>
                        </td>
                        <td className="px-5 py-4 hidden lg:table-cell">
                          <span className="text-xs text-gray-500 dark:text-slate-400">{format(new Date(u.createdAt), 'dd MMM yyyy')}</span>
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => toggleUserStatus(u)}
                              className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500' : 'hover:bg-emerald-50 dark:hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-500'}`}>
                              {u.isActive ? <XCircle size={15} /> : <CheckCircle size={15} />}
                            </button>
                            <button onClick={() => deleteUser(u._id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors">
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {!loading && (
              <div className="px-5 py-3 border-t border-gray-200 dark:border-slate-700/60">
                <Pagination page={userPage} pages={userPages} total={userTotal} onPageChange={setUserPage} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compliance Rules */}
      {tab === 'rules' && (
        <div className="space-y-4 animate-fade-in-up">
          <div className="flex justify-end">
            <Button onClick={() => openRuleModal()} icon={<Plus size={15} />}>Add Rule</Button>
          </div>
          <div className="card overflow-hidden">
            {loading ? (
              <div className="p-5 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-slate-700/60">
                      {['Rule', 'Category', 'Frequency', 'Priority', 'Actions'].map(h => (
                        <th key={h} className={`text-left px-5 py-3.5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider ${h === 'Actions' ? 'text-right' : ''} ${['Frequency'].includes(h) ? 'hidden lg:table-cell' : ''} ${['Category'].includes(h) ? 'hidden md:table-cell' : ''}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-700/60">
                    {rules.map(rule => (
                      <tr key={rule._id} className="hover:bg-gray-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{rule.title}</p>
                          <p className="text-xs text-gray-500 dark:text-slate-400 line-clamp-1 mt-0.5">{rule.description}</p>
                        </td>
                        <td className="px-5 py-4 hidden md:table-cell">
                          <span className="text-xs text-gray-600 dark:text-slate-400 capitalize">{rule.category}</span>
                        </td>
                        <td className="px-5 py-4 hidden lg:table-cell">
                          <span className="text-xs text-gray-600 dark:text-slate-400 capitalize">{rule.frequency?.replace('_', ' ')}</span>
                        </td>
                        <td className="px-5 py-4">
                          <Badge variant={rule.priority === 'critical' ? 'danger' : rule.priority === 'high' ? 'warning' : rule.priority === 'medium' ? 'info' : 'default'} className="capitalize">{rule.priority}</Badge>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => openRuleModal(rule)} className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-500/10 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"><Edit2 size={14} /></button>
                            <button onClick={() => deleteRule(rule._id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Broadcast */}
      {tab === 'broadcast' && (
        <div className="max-w-lg animate-fade-in-up">
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-purple-50 dark:bg-purple-500/10 rounded-xl flex items-center justify-center">
                <Bell size={18} className="text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900 dark:text-slate-100">Broadcast Notification</h2>
                <p className="text-xs text-gray-500 dark:text-slate-400">Send a notification to all platform users</p>
              </div>
            </div>
            <form onSubmit={sendBroadcast} className="space-y-4">
              <Input label="Title *" value={broadcastForm.title} onChange={e => setBroadcastForm(p => ({ ...p, title: e.target.value }))} required placeholder="Notification title" />
              <div>
                <label className="label">Message *</label>
                <textarea className="input resize-none" rows={4} value={broadcastForm.message}
                  onChange={e => setBroadcastForm(p => ({ ...p, message: e.target.value }))} required placeholder="Notification message..." />
              </div>
              <Select label="Type" value={broadcastForm.type} onChange={e => setBroadcastForm(p => ({ ...p, type: e.target.value }))}
                options={[{ value: 'broadcast', label: 'Broadcast' }, { value: 'update', label: 'Update' }, { value: 'system', label: 'System' }]} />
              <Button type="submit" loading={sending} icon={<Bell size={15} />}>Send to All Users</Button>
            </form>
          </div>
        </div>
      )}

      {/* Rule Modal */}
      <Modal isOpen={ruleModal} onClose={() => setRuleModal(false)} title={selectedRule ? 'Edit Rule' : 'Add Compliance Rule'} size="lg">
        <form onSubmit={saveRule} className="space-y-4">
          <Input label="Title *" value={ruleForm.title} onChange={setRule('title')} required />
          <div>
            <label className="label">Description *</label>
            <textarea className="input resize-none" rows={2} value={ruleForm.description} onChange={setRule('description')} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Select label="Category" value={ruleForm.category} onChange={setRule('category')} options={[
              { value: 'tax', label: 'Tax' }, { value: 'labor', label: 'Labor' }, { value: 'environmental', label: 'Environmental' },
              { value: 'food_safety', label: 'Food Safety' }, { value: 'fire_safety', label: 'Fire Safety' },
              { value: 'trade', label: 'Trade' }, { value: 'factory', label: 'Factory' }, { value: 'professional', label: 'Professional' }, { value: 'other', label: 'Other' },
            ]} />
            <Select label="Priority" value={ruleForm.priority} onChange={setRule('priority')} options={[
              { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'critical', label: 'Critical' },
            ]} />
            <Select label="Frequency" value={ruleForm.frequency} onChange={setRule('frequency')} options={[
              { value: 'one_time', label: 'One Time' }, { value: 'monthly', label: 'Monthly' }, { value: 'quarterly', label: 'Quarterly' },
              { value: 'half_yearly', label: 'Half Yearly' }, { value: 'annually', label: 'Annually' },
            ]} />
            <Input label="Governing Body" value={ruleForm.governingBody} onChange={setRule('governingBody')} />
            <Input label="Penalty" value={ruleForm.penalty} onChange={setRule('penalty')} />
            <Input label="Filing Link" value={ruleForm.filingLink} onChange={setRule('filingLink')} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => setRuleModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{selectedRule ? 'Update' : 'Create'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
