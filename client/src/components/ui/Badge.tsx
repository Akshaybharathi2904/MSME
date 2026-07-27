import React from 'react';
import { clsx } from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
  className?: string;
}

const variantStyles: Record<string, React.CSSProperties> = {
  default: { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' },
  success: { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', border: '1px solid var(--success-border)' },
  warning: { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', border: '1px solid var(--warning-border)' },
  danger:  { backgroundColor: 'var(--danger-bg)',  color: 'var(--danger-text)',  border: '1px solid var(--danger-border)' },
  info:    { backgroundColor: 'var(--info-bg)',    color: 'var(--info-text)',    border: '1px solid var(--info-border)' },
  purple:  { backgroundColor: 'rgba(139,92,246,0.12)', color: '#8B5CF6', border: '1px solid rgba(139,92,246,0.25)' },
};

export const Badge = ({ children, variant = 'default', className }: BadgeProps) => (
  <span className={clsx('badge', className)} style={variantStyles[variant]}>
    {children}
  </span>
);

export const statusBadge = (status: string) => {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    completed:      { label: '✓ Completed',   variant: 'success' },
    pending:        { label: '● Pending',      variant: 'warning' },
    in_progress:    { label: '◑ In Progress',  variant: 'info' },
    overdue:        { label: '⚠ Overdue',      variant: 'danger' },
    not_applicable: { label: 'N/A',            variant: 'default' },
  };
  const config = map[status] || { label: status, variant: 'default' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export const priorityBadge = (priority: string) => {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    critical: { label: 'Critical', variant: 'danger' },
    high:     { label: 'High',     variant: 'warning' },
    medium:   { label: 'Medium',   variant: 'info' },
    low:      { label: 'Low',      variant: 'default' },
  };
  const config = map[priority] || { label: priority, variant: 'default' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};
