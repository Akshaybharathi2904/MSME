import React from 'react';
import { clsx } from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple';
  className?: string;
}

const variants = {
  default: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300',
  success: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  warning: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  danger: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
};

export const Badge = ({ children, variant = 'default', className }: BadgeProps) => (
  <span className={clsx('badge', variants[variant], className)}>{children}</span>
);

export const statusBadge = (status: string) => {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    completed: { label: 'Completed', variant: 'success' },
    pending: { label: 'Pending', variant: 'warning' },
    in_progress: { label: 'In Progress', variant: 'info' },
    overdue: { label: 'Overdue', variant: 'danger' },
    not_applicable: { label: 'N/A', variant: 'default' },
  };
  const config = map[status] || { label: status, variant: 'default' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export const priorityBadge = (priority: string) => {
  const map: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    critical: { label: 'Critical', variant: 'danger' },
    high: { label: 'High', variant: 'warning' },
    medium: { label: 'Medium', variant: 'info' },
    low: { label: 'Low', variant: 'default' },
  };
  const config = map[priority] || { label: priority, variant: 'default' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
};
