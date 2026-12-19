import React from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  Calendar, 
  XCircle, 
  FileText, 
  CheckCheck,
  Bookmark
} from 'lucide-react';

export function Badge({ 
  children, 
  variant = 'default', 
  size = 'md',
  icon: Icon,
  className = '',
  ...props 
}) {
  const variants = {
    default: 'bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--surface-border)]',
    primary: 'bg-[var(--primary-subtle)] text-[var(--primary-text)] border-[var(--primary-border)]',
    success: 'bg-[var(--success-subtle)] text-[var(--success-fg)] border-[var(--success-border)]',
    warning: 'bg-[var(--warning-subtle)] text-[var(--warning-fg)] border-[var(--warning-border)]',
    danger: 'bg-[var(--danger-subtle)] text-[var(--danger-fg)] border-[var(--danger-border)]',
    purple: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800',
    teal: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
    outline: 'border-[var(--surface-border)] text-[var(--text-main)] bg-transparent',
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variants[variant] || variants.default} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-3 h-3 shrink-0" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, className = '' }) {
  const configs = {
    submitted: {
      label: 'Submitted',
      variant: 'primary',
      icon: FileText,
    },
    ai_screening: {
      label: 'Under Review',
      variant: 'purple',
      icon: Clock,
    },
    in_review: {
      label: 'In Review',
      variant: 'warning',
      icon: Clock,
    },
    shortlisted: {
      label: 'Shortlisted',
      variant: 'success',
      icon: Bookmark,
    },
    interview: {
      label: 'Interview',
      variant: 'primary',
      icon: Calendar,
    },
    selected: {
      label: 'Selected',
      variant: 'teal',
      icon: CheckCheck,
    },
    rejected: {
      label: 'Rejected',
      variant: 'danger',
      icon: XCircle,
    },
    // Position statuses
    draft: {
      label: 'Draft',
      variant: 'default',
      icon: FileText,
    },
    open: {
      label: 'Active',
      variant: 'success',
      icon: CheckCircle2,
    },
    closed: {
      label: 'Closed',
      variant: 'default',
      icon: XCircle,
    },
  };

  const normalized = (status || 'submitted').toLowerCase().replace('-', '_');
  const config = configs[normalized] || {
    label: status || 'Unknown',
    variant: 'default',
    icon: Clock,
  };

  return (
    <Badge
      variant={config.variant}
      icon={config.icon}
      className={`font-semibold capitalize tracking-tight ${className}`}
    >
      {config.label}
    </Badge>
  );
}

export default Badge;
