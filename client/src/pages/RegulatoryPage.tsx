import React, { useEffect, useState, useCallback } from 'react';
import { BookOpen, ExternalLink, Calendar, Tag } from 'lucide-react';
import { regulatoryService } from '../services';
import type { RegulatoryUpdate } from '../types';
import { Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Pagination } from '../components/ui/Pagination';
import { Modal } from '../components/ui/Modal';
import { format } from 'date-fns';

const SECTORS = [
  { value: '', label: 'All Sectors' }, { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'food', label: 'Food' }, { value: 'it', label: 'IT' },
  { value: 'retail', label: 'Retail' }, { value: 'construction', label: 'Construction' },
  { value: 'healthcare', label: 'Healthcare' }, { value: 'finance', label: 'Finance' },
];

const CATEGORIES = [
  { value: '', label: 'All Categories' }, { value: 'gst', label: 'GST' }, { value: 'labor', label: 'Labor' },
  { value: 'environmental', label: 'Environmental' }, { value: 'trade', label: 'Trade' },
  { value: 'tax', label: 'Tax' }, { value: 'other', label: 'Other' },
];

const categoryColors: Record<string, 'info' | 'success' | 'warning' | 'danger' | 'purple' | 'default'> = {
  gst: 'info', labor: 'success', environmental: 'success', trade: 'purple', tax: 'warning', other: 'default',
};

export const RegulatoryPage = () => {
  const [updates, setUpdates] = useState<RegulatoryUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sector, setSector] = useState('');
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState<RegulatoryUpdate | null>(null);

  const fetchUpdates = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await regulatoryService.getAll({ page, limit: 10, sector, category });
      setUpdates(data.updates);
      setTotal(data.total);
      setPages(data.pages);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, [page, sector, category]);

  useEffect(() => { fetchUpdates(); }, [fetchUpdates]);

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="page-title">Regulatory Updates</h1>
        <p className="page-subtitle">Latest compliance and regulatory news for your business</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Select value={sector} onChange={e => { setSector(e.target.value); setPage(1); }} options={SECTORS} className="sm:w-44" />
        <Select value={category} onChange={e => { setCategory(e.target.value); setPage(1); }} options={CATEGORIES} className="sm:w-44" />
        {(sector || category) && (
          <button onClick={() => { setSector(''); setCategory(''); setPage(1); }}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {/* Updates */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="flex gap-2">
                <div className="skeleton h-5 w-16 rounded-full" />
                <div className="skeleton h-5 w-20 rounded-full" />
              </div>
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : updates.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: 'var(--primary-subtle)' }}>
            <BookOpen size={28} style={{ color: 'var(--primary-text)' }} />
          </div>
          <p className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>No regulatory updates found</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-tertiary)' }}>Try adjusting your filters</p>
        </div>
      ) : (
        <div className="space-y-3">
          {updates.map(update => (
            <div
              key={update._id}
              className="card-hover p-5 cursor-pointer"
              onClick={() => setSelected(update)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2.5 flex-wrap">
                    <Badge variant={categoryColors[update.category] || 'default'} className="capitalize">{update.category}</Badge>
                    <Badge variant="default" className="capitalize">{update.sector}</Badge>
                    {update.effectiveDate && (
                      <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
                        <Calendar size={10} />
                        Effective: {format(new Date(update.effectiveDate), 'dd MMM yyyy')}
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold mb-1.5 leading-snug" style={{ color: 'var(--text-primary)' }}>{update.title}</h3>
                  <p className="text-sm line-clamp-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{update.summary}</p>
                  <div className="flex items-center gap-3 mt-3">
                    {update.source && <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>Source: {update.source}</span>}
                    <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{format(new Date(update.createdAt), 'dd MMM yyyy')}</span>
                  </div>
                </div>
                <ExternalLink size={15} style={{ color: 'var(--text-tertiary)' }} className="flex-shrink-0 mt-1" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && updates.length > 0 && (
        <div className="card px-5 py-3">
          <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
        </div>
      )}

      {/* Detail Modal */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Regulatory Update" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <Badge variant={categoryColors[selected.category] || 'default'} className="capitalize">{selected.category}</Badge>
              <Badge variant="default" className="capitalize">{selected.sector}</Badge>
            </div>
            <h3 className="text-base font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>{selected.title}</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{selected.summary}</p>
            {selected.content && (
              <div className="p-4 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                <p className="text-sm whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-primary)' }}>{selected.content}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              {selected.source && (
                <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <p className="text-xs mb-1" style={{ color: 'var(--text-tertiary)' }}>Source</p>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{selected.source}</p>
                </div>
              )}
              {selected.effectiveDate && (
                <div className="p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <p className="text-xs mb-1" style={{ color: 'var(--text-tertiary)' }}>Effective Date</p>
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{format(new Date(selected.effectiveDate), 'dd MMM yyyy')}</p>
                </div>
              )}
            </div>
            {selected.sourceUrl && (
              <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                style={{ color: 'var(--primary-text)' }}>
                <ExternalLink size={14} /> View official source
              </a>
            )}
            {selected.tags && selected.tags.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {selected.tags.map(tag => (
                  <span key={tag} className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full"
                    style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}>
                    <Tag size={9} /> {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
