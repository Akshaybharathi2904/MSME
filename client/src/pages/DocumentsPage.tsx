import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Upload, Trash2, Download, FileText, Eye, Search, X,
  HardDrive, AlertCircle, File, Image, FileSpreadsheet
} from 'lucide-react';
import { documentService } from '../services';
import type { Document } from '../types';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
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
  if (days < 0) return { label: 'Expired', variant: 'danger' as const, days };
  if (days <= 30) return { label: `${days}d left`, variant: 'warning' as const, days };
  return { label: `${days}d left`, variant: 'success' as const, days };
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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) onFileChange(dropped);
  };

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
        dragging ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 scale-[1.01]' :
        file ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' :
        'border-gray-300 dark:border-slate-600 hover:border-indigo-400 hover:bg-gray-50 dark:hover:bg-slate-800/60'
      }`}
    >
      <input ref={inputRef} type="file" className="hidden" onChange={e => onFileChange(e.target.files?.[0] || null)}
        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" />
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
          <p className="text-xs text-gray-400 mt-0.5">PDF, JPG, PNG, DOC, XLS up to 10MB</p>
        </div>
      )}
    </div>
  );
};

export const DocumentsPage = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [uploadModal, setUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: '', category: 'other', expiryDate: '', issueDate: '',
    issuingAuthority: '', documentNumber: '', notes: ''
  });

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await documentService.getAll({ page, limit: 12, search, category: categoryFilter });
      setDocuments(data.documents);
      setTotal(data.total);
      setPages(data.pages);
    } catch { toast.error('Failed to load documents'); }
    finally { setLoading(false); }
  }, [page, search, categoryFilter]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error('Please select a file');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      Object.entries(form).forEach(([k, v]) => v && formData.append(k, v));
      await documentService.upload(formData);
      toast.success('Document uploaded successfully');
      setUploadModal(false);
      setFile(null);
      setForm({ title: '', category: 'other', expiryDate: '', issueDate: '', issuingAuthority: '', documentNumber: '', notes: '' });
      fetchDocuments();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally { setUploading(false); }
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

  // Calculate total storage
  const totalStorage = documents.reduce((acc, d) => acc + (d.fileSize || 0), 0);
  const storageLimit = 100 * 1024 * 1024; // 100MB display limit
  const storagePercent = Math.min((totalStorage / storageLimit) * 100, 100);

  return (
    <div className="space-y-5 max-w-7xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Document Vault</h1>
          <p className="page-subtitle">{total} documents stored securely</p>
        </div>
        <Button onClick={() => setUploadModal(true)} icon={<Upload size={15} />}>Upload Document</Button>
      </div>

      {/* Storage indicator */}
      <div className="card p-4">
        <div className="flex items-center gap-4">
          <div className="w-9 h-9 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl flex items-center justify-center flex-shrink-0">
            <HardDrive size={17} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-xs font-semibold text-gray-700 dark:text-slate-300">Storage Used</p>
              <p className="text-xs text-gray-500 dark:text-slate-400">{formatFileSize(totalStorage)} / 100 MB</p>
            </div>
            <div className="w-full bg-gray-100 dark:bg-slate-700 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full transition-all duration-500 ${storagePercent > 80 ? 'bg-red-500' : storagePercent > 60 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                style={{ width: `${storagePercent}%` }}
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                className="input pl-9 w-48 text-xs"
                placeholder="Search documents..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
            <select
              className="input w-44 text-xs"
              value={categoryFilter}
              onChange={e => { setCategoryFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Categories</option>
              {DOC_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            {(search || categoryFilter) && (
              <button onClick={() => { setSearch(''); setCategoryFilter(''); setPage(1); }}
                className="btn-secondary flex items-center gap-1.5 text-xs">
                <X size={13} /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Documents grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card p-4 space-y-3">
              <div className="flex gap-3">
                <div className="skeleton w-10 h-10 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-3/4" />
                  <div className="skeleton h-3 w-1/2" />
                </div>
              </div>
              <div className="skeleton h-3 w-full" />
            </div>
          ))}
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
          <Button onClick={() => setUploadModal(true)} icon={<Upload size={15} />}>Upload Document</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {documents.map(doc => {
              const expiry = getExpiryStatus(doc.expiryDate);
              const FileIcon = getFileIcon(doc.mimeType);
              return (
                <div key={doc._id} className="card-hover p-4 group">
                  <div className="flex items-start gap-3 mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      expiry?.variant === 'danger' ? 'bg-red-50 dark:bg-red-500/10' :
                      expiry?.variant === 'warning' ? 'bg-amber-50 dark:bg-amber-500/10' :
                      'bg-indigo-50 dark:bg-indigo-500/10'
                    }`}>
                      <FileIcon size={18} className={
                        expiry?.variant === 'danger' ? 'text-red-500' :
                        expiry?.variant === 'warning' ? 'text-amber-500' :
                        'text-indigo-600 dark:text-indigo-400'
                      } />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 truncate leading-tight">{doc.title}</p>
                      <p className="text-xs text-gray-400 dark:text-slate-500 capitalize mt-0.5">{doc.category.replace(/_/g, ' ')}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-400 dark:text-slate-500">Uploaded</span>
                      <span className="text-gray-600 dark:text-slate-400 font-medium">
                        {format(new Date(doc.uploadDate || doc.createdAt), 'dd MMM yyyy')}
                      </span>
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
                    <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 py-1.5 rounded-lg transition-colors">
                      <Eye size={12} /> Preview
                    </a>
                    <a href={doc.fileUrl} download
                      className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 py-1.5 rounded-lg transition-colors">
                      <Download size={12} /> Download
                    </a>
                    <button onClick={() => handleDelete(doc._id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-500/10 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {pages > 1 && (
            <div className="card px-5 py-3">
              <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      {/* Upload Modal */}
      <Modal isOpen={uploadModal} onClose={() => setUploadModal(false)} title="Upload Document" size="lg">
        <form onSubmit={handleUpload} className="space-y-4">
          <DropZone file={file} onFileChange={setFile} />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Document Title *" value={form.title} onChange={set('title')} required placeholder="e.g. GST Certificate 2024" />
            <Select label="Category *" value={form.category} onChange={set('category')} options={DOC_CATEGORIES} />
            <Input label="Issue Date" type="date" value={form.issueDate} onChange={set('issueDate')} />
            <Input label="Expiry Date" type="date" value={form.expiryDate} onChange={set('expiryDate')} />
            <Input label="Issuing Authority" value={form.issuingAuthority} onChange={set('issuingAuthority')} placeholder="e.g. GST Department" />
            <Input label="Document Number" value={form.documentNumber} onChange={set('documentNumber')} placeholder="Certificate number" />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={set('notes')} placeholder="Additional notes..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={() => setUploadModal(false)}>Cancel</Button>
            <Button type="submit" loading={uploading} icon={<Upload size={15} />}>Upload Document</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
