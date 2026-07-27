import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  onPageChange: (page: number) => void;
}

export const Pagination = ({ page, pages, total, onPageChange }: PaginationProps) => {
  if (pages <= 1) return null;

  const getPageNumbers = () => {
    const delta = 2;
    const range: number[] = [];
    for (let i = Math.max(2, page - delta); i <= Math.min(pages - 1, page + delta); i++) range.push(i);
    if (page - delta > 2) range.unshift(-1);
    if (page + delta < pages - 1) range.push(-1);
    range.unshift(1);
    if (pages > 1) range.push(pages);
    return range;
  };

  const btnBase: React.CSSProperties = {
    borderRadius: '0.5rem',
    fontSize: '0.75rem',
    fontWeight: 600,
    transition: 'all 0.15s ease',
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
  };

  return (
    <div className="flex items-center justify-between">
      <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>{total} total results</p>
      <div className="flex items-center gap-1">
        <button onClick={() => onPageChange(page - 1)} disabled={page === 1}
          className="p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={e => !e.currentTarget.disabled && (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
          <ChevronLeft size={15} />
        </button>

        {getPageNumbers().map((p, i) =>
          p === -1 ? (
            <span key={`e-${i}`} className="w-8 text-center text-sm" style={{ color: 'var(--text-tertiary)' }}>…</span>
          ) : (
            <button key={p} onClick={() => onPageChange(p)}
              style={{
                ...btnBase,
                width: '2rem', height: '2rem',
                backgroundColor: p === page ? 'var(--primary)' : 'transparent',
                color: p === page ? '#fff' : 'var(--text-secondary)',
                boxShadow: p === page ? '0 2px 8px rgba(99,102,241,0.35)' : 'none',
              }}
              onMouseEnter={e => p !== page && (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
              onMouseLeave={e => p !== page && (e.currentTarget.style.backgroundColor = 'transparent')}>
              {p}
            </button>
          )
        )}

        <button onClick={() => onPageChange(page + 1)} disabled={page === pages}
          className="p-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={e => !e.currentTarget.disabled && (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};
