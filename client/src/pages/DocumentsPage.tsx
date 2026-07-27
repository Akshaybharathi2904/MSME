import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Upload, Trash2, FileText, Eye, Search, X,
  HardDrive, Image, FileSpreadsheet, Sparkles, CheckCircle2,
  Shield, Loader2
} from 'lucide-react';
import { documentService, documentAIService, documentVerifyService } from '../services';
import type { Document } from '../types';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { useLang } from '../context/LanguageContext';
import { format, differenceInDays } from 'date-fns';
import toast from 'react-hot-toast';

const DOC_CATEGORIES = [
  { value: 'gst', label: 'GST Certificate' }, { value: 'pan', label: 'PAN Card' },
  { value: 'trade_license', label: 'Trade License' }, { value: 'factory_license', label: 'Factory License' },
  { value: 'fire_safety', label: 'Fire Safety' }, { value: 'pollution', label: 'Pollution Certificate' },
  { value: 'fssai', label: 'FSSAI License' }, { value: 'epf', label: 'EPF Registration' },
  { value: 'esi', label: 'ESI Registration' }, { value: 'shops_establishment', label: 'Shops & Establishment' },
  { value: 'professional_tax', label: 'Professional Tax' }, { value: 'other', label: 'Other' },
];

const getExpiryStatus = (expiryDate?: string) => {
  if (!expiryDate) return null;
  const days = differenceInDays(new Date(expiryDate), new Date());
  if (days < 0) return { label: 'Expired', variant: 'danger' as const };
  if (days <= 30) return { label: `${days}d left`, variant: 'warning' as const };
  return { label: `${days}d left`, variant: 'success' as const };
};

const getFileIcon = (mimeType?: string) => {
  if (!mimeType) return FileText;
  if (mimeType.startsWith('image/')) return Image;
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return FileSpreadsheet;
  return FileText;
};

const formatFileSize = (bytes?: number) => {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const DropZone = ({ file, onFileChange }: { file: File | null; onFileChange: (f: File | null) => void }) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) onFileChange(f); }}
      onClick={() => inputRef.current?.click()}
      className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
        dragging ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 scale-[1.01]' :
        file ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' :
        'border-gray-300 dark:border-slate-600 hover:border-indigo-400 hover:bg-gray-50 dark:hover:bg-slate-800/60'
      }`}
    >
      <input ref={inputRef} type="file" className="hidden" onChange={e => onFileChange(e.target.files?.[0] || null)} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" />
      {file ? (
        <div className="text-center px-4">
          <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-500/20 rounded-xl flex items-center justify-center mx-auto mb-2">
            <FileText size={20} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 truncate max-w-[200px]">{file.name}</p>
          <p className="text-xs text-gray-400 mt-0.5">{formatFileSize(file.size)}</p>
        </div>
      ) : (
        <div className="text-center px-4">
          <div className="w-10 h-10 bg-gray-100 dark:bg-slate-700 rounded-xl flex items-center justify-center mx-auto mb-2">
            <Upload size={20} className="text-gray-400" />
          </div>
          <p className="text-sm font-medium text-gray-600 dark:text-slate-400">
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Click to upload</span> or drag & drop
          </p>
          <p className="text-xs text-gray-400 mt-0.5">PDF, JPG, PNG up to 10MB</p>
        </div>
      )}
    </div>
  );
};

const EMPTY_FORM = { title: '', category: 'other', expiryDate: '', issueDate: '', renewalDate: '', issuingAuthority: '', documentNumber: '', notes: '', compliance: '' };

export const DocumentsPage = () => {
  const { t } = useLang();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [uploadModal, setUploadModal] = useState(false);

  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [aiExtracted, setAiExtracted] = useState(false);
  const [aiFields, setAiFields] = useState<Set<string>>(new Set());
  const [matchedCompliance, setMatchedCompliance] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await documentService.getAll({ page, limit: 12, search, category: categoryFilter });
      setDocuments(data.documents);
      setTotal(data.total);
      setPages(data.pages);
    } catch {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [page, search, categoryFilter]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    if (!file) return;

    const scan = async () => {
      setAnalyzing(true);
      setAiExtracted(false);
      setAiFields(new Set());
      try {
        const fd = new FormData();
        fd.append('file', file);
        const { data } = await documentAIService.analyze(fd);
        if (data.extracted) {
          const ex = data.extracted;
          
          setForm(prev => {
            const filled: Record<string, string> = { ...prev };
            const newFields = new Set<string>();

            const tryFill = (key: string, val: string | undefined | null) => {
              if (val && !prev[key as keyof typeof prev]) {
                filled[key] = val;
                newFields.add(key);
              }
            };

            tryFill('title', ex.title || ex.documentType);
            tryFill('category', ex.category);
            tryFill('issuingAuthority', ex.issuingAuthority);
            tryFill('documentNumber', ex.documentNumber);
            tryFill('issueDate', ex.issueDate);
            tryFill('expiryDate', ex.expiryDate);
            tryFill('renewalDate', ex.renewalDate);

            setAiFields(newFields);
            return filled as any;
          });

          setAiExtracted(true);
          if (data.matchedCompliance) setMatchedCompliance(data.matchedCompliance);
          toast.success('AI auto-filled document details');
        }
      } catch {
        // Silent fail — user fills manually
      } finally {
        setAnalyzing(false);
      }
    };
    scan();
  }, [file]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      Object.entries(form).forEach(([k, v]) => v && formData.append(k, v));
      if (matchedCompliance && !form.compliance) formData.append('compliance', matchedCompliance);
      formData.append('aiExtracted', String(aiExtracted));
      await documentService.upload(formData);
      toast.success('Document uploaded successfully');
      setUploadModal(false);
      resetForm();
      fetchDocuments();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally { setUploading(false); }
  };

  const resetForm = () => {
    setFile(null);
    setForm({ ...EMPTY_FORM });
    setAiExtracted(false);
    setMatchedCompliance(null);
    setAiFields(new Set());
  };

  const handleVerify = async (id: string) => {
    try {
      await documentVerifyService.verify(id);
      toast.success('Document verified! Compliance marked as completed.');
      fetchDocuments();
    } catch { toast.error('Verification failed'); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this document?')) return;
    try {
      await documentService.delete(id);
      toast.success('Document deleted');
      fetchDocuments();
    } catch { toast.error('Failed to delete'); }
  };

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [field]: e.target.value }));

  const totalStorage = documents.reduce((acc, d) => acc + (d.fileSize || 0), 0);
  const storagePercent = Math.min((totalStorage / (100 * 1024 * 1024)) * 100, 100);

  return (
    <div className="space-y-5 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">{t('documentVault')}</h1>
          <p className="page-subtitle">{total} documents stored securely</p>
        </div>
        <Button onClick={() => { resetForm(); setUploadModal(true); }} icon={<Upload size={15} />}>{t('uploadDoc')}</Button>
      </div>

      {/* Storage + filters */}
      <div className="card p-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="w-9 h-9 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
            <HardDrive size={17} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="flex-1 min-w-[160px]">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-semibold text-gray-700 dark:text-slate-300">Storage Used</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">{formatFileSize(totalStorage)} / 100 MB</p>
            </div>
            <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1.5">
              <div className={`h-1.5 rounded-full transition-all duration-500 ${storagePercent > 80 ? 'bg-red-500' : storagePercent > 60 ? 'bg-amber-500' : 'bg-indigo-500'}`} style={{ width: `${storagePercent}%` }} />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input pl-9 w-48 text-xs" placeholder="Search documents..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <select className="input w-44 text-xs" value={categoryFilter} onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}>
              <option value="">All Categories</option>
              {DOC_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            {(search || categoryFilter) && (
              <button onClick={() => { setSearch(''); setCategoryFilter(''); setPage(1); }} className="btn-secondary flex items-center gap-1.5 text-xs">
                <X size={13} /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Documents grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="card p-4 space-y-3"><div className="skeleton h-10 w-10 rounded-xl" /><div className="skeleton h-3.5 w-3/4" /><div className="skeleton h-3 w-1/2" /></div>)}
        </div>
      ) : documents.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-500/10 rounded-2xl flex items-center justify-center mb-4">
            <FileText size={28} className="text-indigo-400" />
          </div>
          <p className="text-base font-semibold text-gray-700 dark:text-slate-300">No documents found</p>
          <p className="text-sm text-gray-400 dark:text-slate-500 mt-1 mb-5">
            {search || categoryFilter ? 'Try adjusting your filters' : 'Upload your first compliance document'}
          </p>
          <Button onClick={() => { resetForm(); setUploadModal(true); }} icon={<Upload size={15} />}>{t('uploadDoc')}</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {documents.map(doc => {
              const expiry = getExpiryStatus(doc.expiryDate);
              const FileIcon = getFileIcon(doc.mimeType);
              const isVerified = doc.verificationStatus === 'verified';
              return (
                <div key={doc._id} className="card-hover p-4 group">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      expiry?.variant === 'danger' ? 'bg-red-50 dark:bg-red-500/10' :
                      expiry?.variant === 'warning' ? 'bg-amber-50 dark:bg-amber-500/10' :
                      'bg-indigo-50 dark:bg-indigo-500/10'
                    }`}>
                      <FileIcon size={18} className={expiry?.variant === 'danger' ? 'text-red-500' : expiry?.variant === 'warning' ? 'text-amber-500' : 'text-indigo-600 dark:text-indigo-400'} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 truncate leading-tight">{doc.title}</p>
                      <p className="text-xs text-gray-400 dark:text-slate-500 capitalize mt-0.5">{doc.category.replace(/_/g, ' ')}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-3">
                    {doc.aiExtracted && (
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-lg">
                        <Sparkles size={9} /> AI Auto-filled
                      </div>
                    )}
                    {isVerified && (
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-lg">
                        <CheckCircle2 size={9} /> {t('verified')}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-400 dark:text-slate-500">Uploaded</span>
                      <span className="text-gray-600 dark:text-slate-400 font-medium">{format(new Date(doc.uploadDate || doc.createdAt), 'dd MMM yyyy')}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-400 dark:text-slate-500">Size</span>
                      <span className="text-gray-600 dark:text-slate-400 font-medium">{formatFileSize(doc.fileSize)}</span>
                    </div>
                    {expiry && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400 dark:text-slate-500">Expiry</span>
                        <Badge variant={expiry.variant}>{expiry.label}</Badge>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 pt-3 border-t border-gray-100 dark:border-slate-700/60 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 py-1.5 rounded-lg transition-colors">
                      <Eye size={12} /> View
                    </a>
                    {!isVerified && (
                      <button onClick={() => handleVerify(doc._id)} className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 py-1.5 rounded-lg transition-colors">
                        <Shield size={12} /> Verify
                      </button>
                    )}
                    <button onClick={() => handleDelete(doc._id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {pages > 1 && <div className="card px-5 py-3"><Pagination page={page} pages={pages} total={total} onPageChange={setPage} /></div>}
        </>
      )}

      {/* Upload Modal */}
      <Modal isOpen={uploadModal} onClose={() => { setUploadModal(false); resetForm(); }} title="Upload Document" size="lg">
        <form onSubmit={handleUpload} className="space-y-4">
          <DropZone file={file} onFileChange={setFile} />

          {/* AI status */}
          {analyzing && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30">
              <Loader2 size={15} className="text-indigo-600 animate-spin flex-shrink-0" />
              <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400">{t('analyzing')}</p>
            </div>
          )}
          {aiExtracted && !analyzing && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
              <Sparkles size={15} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{t('autoFilled')}</p>
                <p className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 mt-0.5">Review and confirm the details below</p>
              </div>
            </div>
          )}
          {matchedCompliance && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30">
              <CheckCircle2 size={15} className="text-blue-600 dark:text-blue-400 flex-shrink-0" />
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Matched to a compliance — will be linked automatically</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {(['title', 'category', 'issueDate', 'expiryDate', 'renewalDate', 'issuingAuthority', 'documentNumber'] as const).map(field => {
              const isAI = aiFields.has(field);
              const label: Record<string, string> = {
                title: 'Document Title *', category: 'Category *', issueDate: 'Issue Date',
                expiryDate: 'Expiry Date', renewalDate: 'Renewal Date (auto)', issuingAuthority: 'Issuing Authority', documentNumber: 'Document Number',
              };
              if (field === 'category') return (
                <div key={field} className="relative">
                  {isAI && <span className="absolute -top-1 right-0 text-[9px] font-bold text-indigo-500 flex items-center gap-0.5"><Sparkles size={8} />AI</span>}
                  <Select label={label[field]} value={form[field]} onChange={set(field)} options={DOC_CATEGORIES} />
                </div>
              );
              return (
                <div key={field} className="relative">
                  {isAI && <span className="absolute -top-1 right-0 text-[9px] font-bold text-indigo-500 flex items-center gap-0.5"><Sparkles size={8} />AI</span>}
                  <Input
                    label={label[field]}
                    type={['issueDate', 'expiryDate', 'renewalDate'].includes(field) ? 'date' : 'text'}
                    value={form[field]}
                    onChange={set(field)}
                    required={field === 'title'}
                    placeholder={field === 'title' ? 'e.g. GST Certificate 2024' : field === 'issuingAuthority' ? 'e.g. GST Department' : ''}
                    className={isAI ? 'border-indigo-300 dark:border-indigo-500/50 bg-indigo-50/30 dark:bg-indigo-500/5' : ''}
                  />
                </div>
              );
            })}
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={set('notes')} placeholder="Additional notes..." />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => { setUploadModal(false); resetForm(); }}>Cancel</Button>
            <Button type="submit" loading={uploading} icon={<Upload size={15} />}>Upload Document</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
