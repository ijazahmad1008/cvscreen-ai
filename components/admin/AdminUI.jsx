'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  XCircle,
  FileText,
  Bookmark,
  CheckCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  X,
  MoreHorizontal,
  ChevronLeft,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react';
import {
  getHrStatusMeta,
  getPositionStatusMeta,
  getScreeningStatusMeta,
} from '@/lib/constants/recruitmentStatus';

/* ============================================================
 * Shared Design Token Class Presets
 * ============================================================ */
export const HR_INPUT_CLASS =
  'w-full h-10 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] transition-colors duration-150 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 disabled:opacity-60 disabled:bg-[var(--surface-muted)]';

export const HR_TEXTAREA_CLASS =
  'w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] transition-colors duration-150 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/20 disabled:opacity-60 disabled:bg-[var(--surface-muted)]';

export const HR_BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-sm font-semibold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm';

export const HR_BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] text-[var(--text-main)] text-sm font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed';

export const HR_BTN_DANGER =
  'inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-lg bg-[var(--danger)] hover:opacity-90 text-white text-sm font-semibold transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed';

const TONE_CLASSES = {
  primary: 'bg-[var(--primary-subtle)] text-[var(--primary-text)] border-[var(--primary-border)]',
  success: 'bg-[var(--success-subtle)] text-[var(--success-fg)] border-[var(--success-border)]',
  warning: 'bg-[var(--warning-subtle)] text-[var(--warning-fg)] border-[var(--warning-border)]',
  danger: 'bg-[var(--danger-subtle)] text-[var(--danger-fg)] border-[var(--danger-border)]',
  info: 'bg-[var(--info-subtle)] text-[var(--info-fg)] border-[var(--info-border)]',
  purple: 'bg-[var(--brand-accent-subtle)] text-[#6D28D9] dark:text-[#C4B5FD] border-[var(--brand-accent-border)]',
  teal: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60',
  neutral: 'bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--surface-border)]',
};

const STATUS_ICONS = {
  submitted: FileText,
  ai_screening: Sparkles,
  in_review: Clock,
  shortlisted: Bookmark,
  interview: Calendar,
  selected: CheckCheck,
  rejected: XCircle,
  draft: FileText,
  open: CheckCircle2,
  closed: XCircle,
  completed: CheckCircle2,
  processing: Sparkles,
  pending: Clock,
  failed: AlertCircle,
};

/* ============================================================
 * PageHeader & Breadcrumbs
 * ============================================================ */
export function PageHeader({ breadcrumbs = [], title, description, actions = null }) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--surface-border)] pb-5">
      <div className="min-w-0 space-y-1">
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1 text-xs font-medium text-[var(--text-muted)]">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.label}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" aria-hidden="true" />}
                {crumb.href ? (
                  <Link href={crumb.href} className="hover:text-[var(--primary-text)] transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-[var(--text-main)] font-semibold">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-[var(--text-main)]">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[var(--text-muted)] max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}

/* ============================================================
 * SurfaceCard & ChartContainer
 * ============================================================ */
export function SurfaceCard({ children, className = '', padding = '' }) {
  return (
    <section
      className={`rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft transition-colors ${padding} ${className}`}
    >
      {children}
    </section>
  );
}

export function ChartContainer({ title, subtitle, action = null, children, className = '' }) {
  return (
    <SurfaceCard className={`p-5 flex flex-col ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="text-[16px] font-semibold text-[var(--text-main)] leading-snug">{title}</h2>
          {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </SurfaceCard>
  );
}

/* ============================================================
 * KpiCard (compact, accurate trend state, neutral baseline)
 * ============================================================ */
export function KpiCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  trend = null, // { value: number | null, label: string, invertSentiment?: boolean }
  sublabel = '',
  href = '',
}) {
  const iconToneClasses = {
    primary: 'bg-[var(--primary-subtle)] text-[var(--primary-text)] border-[var(--primary-border)]',
    success: 'bg-[var(--success-subtle)] text-[var(--success-fg)] border-[var(--success-border)]',
    warning: 'bg-[var(--warning-subtle)] text-[var(--warning-fg)] border-[var(--warning-border)]',
    danger: 'bg-[var(--danger-subtle)] text-[var(--danger-fg)] border-[var(--danger-border)]',
    purple: 'bg-[var(--brand-accent-subtle)] text-[#6D28D9] dark:text-[#C4B5FD] border-[var(--brand-accent-border)]',
    info: 'bg-[var(--info-subtle)] text-[var(--info-fg)] border-[var(--info-border)]',
    neutral: 'bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--surface-border)]',
  };

  let trendNode = null;
  if (trend) {
    if (trend.value === null || trend.value === undefined) {
      trendNode = (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
          <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{trend.label || 'No prior baseline'}</span>
        </span>
      );
    } else if (trend.value === 0) {
      trendNode = (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
          <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{trend.label || 'No change vs prior period'}</span>
        </span>
      );
    } else {
      const isUp = trend.value > 0;
      const favorable = trend.invertSentiment ? !isUp : isUp;
      trendNode = (
        <span
          className={`inline-flex items-center gap-1 text-xs font-semibold ${
            favorable ? 'text-[var(--success-fg)]' : 'text-[var(--danger-fg)]'
          }`}
        >
          {isUp ? (
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {Math.abs(trend.value)}% {trend.label || 'vs prior 7 days'}
          </span>
        </span>
      );
    }
  } else if (sublabel) {
    trendNode = <span className="text-xs text-[var(--text-muted)]">{sublabel}</span>;
  }

  const cardInner = (
    <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-soft hover:border-[var(--primary)]/40 transition-colors h-full flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-[var(--text-muted)] truncate">{label}</span>
        {Icon && (
          <span
            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
              iconToneClasses[tone] || iconToneClasses.primary
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <div>
        <div className="text-[28px] sm:text-[30px] leading-none font-bold tracking-tight text-[var(--text-main)] tabular-nums">
          {value}
        </div>
        {trendNode && <div className="mt-2">{trendNode}</div>}
      </div>
    </div>
  );

  return href ? (
    <Link href={href} className="block focus-visible:rounded-xl">
      {cardInner}
    </Link>
  ) : (
    cardInner
  );
}

/* ============================================================
 * HrStatusBadge & AiScoreIndicator
 * ============================================================ */
export function HrStatusBadge({ status, kind = 'application', className = '' }) {
  const meta =
    kind === 'position'
      ? getPositionStatusMeta(status)
      : kind === 'screening'
      ? getScreeningStatusMeta(status)
      : getHrStatusMeta(status);
  const Icon = STATUS_ICONS[meta.key] || Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
        TONE_CLASSES[meta.tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function AiScoreIndicator({ score, showBar = true, compact = false }) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
        Pending
      </span>
    );
  }
  const n = Math.max(0, Math.min(100, Math.round(Number(score))));
  const level =
    n >= 80
      ? { badge: TONE_CLASSES.success, bar: 'bg-emerald-600 dark:bg-emerald-400', label: 'Strong' }
      : n >= 60
      ? { badge: TONE_CLASSES.info, bar: 'bg-sky-600 dark:bg-sky-400', label: 'Moderate' }
      : n >= 40
      ? { badge: TONE_CLASSES.warning, bar: 'bg-amber-600 dark:bg-amber-400', label: 'Partial' }
      : { badge: TONE_CLASSES.danger, bar: 'bg-rose-600 dark:bg-rose-400', label: 'Low' };

  return (
    <div className="inline-flex items-center gap-2.5" title={`Advisory AI match score: ${n}% (${level.label} alignment)`}>
      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums ${level.badge}`}>
        <span>{n}%</span>
        {!compact && <span className="font-medium opacity-85 hidden sm:inline">· {level.label}</span>}
      </span>
      {showBar && (
        <div className="hidden md:block w-14 h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden border border-[var(--surface-border)]/60" aria-hidden="true">
          <div className={`h-full rounded-full ${level.bar}`} style={{ width: `${n}%` }} />
        </div>
      )}
    </div>
  );
}

/* ============================================================
 * ToastBanner (Inline accessible alert/notice banner)
 * ============================================================ */
export function ToastBanner({ tone = 'info', message, onDismiss = null, action = null }) {
  if (!message) return null;
  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };
  const styles = {
    success: TONE_CLASSES.success,
    error: TONE_CLASSES.danger,
    warning: TONE_CLASSES.warning,
    info: TONE_CLASSES.info,
  };
  const Icon = icons[tone] || Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm font-medium ${
        styles[tone] || styles.info
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span className="leading-snug">{message}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ============================================================
 * EmptyPanel & DataSkeleton
 * ============================================================ */
export function EmptyPanel({ icon: Icon = FileText, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-12 h-12 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] flex items-center justify-center text-[var(--text-muted)] mb-3.5">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-[var(--text-main)]">{title}</h3>
      {description && (
        <p className="text-xs text-[var(--text-muted)] mt-1 max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DataSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-[var(--surface-border)]" aria-busy="true" aria-label="Loading data">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-4 p-4 animate-pulse">
          <div className="w-9 h-9 rounded-full bg-[var(--surface-muted)] shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 bg-[var(--surface-muted)] rounded w-1/3" />
            <div className="h-3 bg-[var(--surface-muted)] rounded w-1/2" />
          </div>
          <div className="h-6 bg-[var(--surface-muted)] rounded w-20 hidden sm:block" />
          <div className="h-6 bg-[var(--surface-muted)] rounded w-16" />
        </div>
      ))}
    </div>
  );
}

/* ============================================================
 * ConfirmDialog (Replaces native window.confirm cleanly)
 * ============================================================ */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-2xl overflow-hidden"
      >
        <div className="p-5 flex items-start gap-3.5">
          <div
            className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
              variant === 'danger' ? TONE_CLASSES.danger : TONE_CLASSES.warning
            }`}
          >
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-dialog-title" className="text-base font-semibold text-[var(--text-main)]">
              {title}
            </h2>
            {description && (
              <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">{description}</p>
            )}
          </div>
        </div>
        <div className="px-5 py-3.5 border-t border-[var(--surface-border)] bg-[var(--surface-muted)]/60 flex items-center justify-end gap-2">
          <button type="button" disabled={busy} onClick={onCancel} className={HR_BTN_SECONDARY}>
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={variant === 'danger' ? HR_BTN_DANGER : HR_BTN_PRIMARY}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
 * ActionMenu (Accessible contextual overflow dropdown)
 * ============================================================ */
export function ActionMenu({ items = [], label = 'More actions' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-1.5 w-48 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-lg py-1 z-50"
        >
          {items.map((item) => {
            const Icon = item.icon;
            const cls = `w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-left transition-colors ${
              item.danger
                ? 'text-[var(--danger-fg)] hover:bg-[var(--danger-subtle)]'
                : 'text-[var(--text-main)] hover:bg-[var(--surface-muted)]'
            }`;
            if (item.href) {
              return (
                <Link
                  key={item.label}
                  role="menuitem"
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cls}
                >
                  {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                  <span>{item.label}</span>
                </Link>
              );
            }
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onClick?.();
                }}
                className={cls}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================
 * PaginationBar
 * ============================================================ */
export function PaginationBar({ page, totalPages, totalItems, pageSize, onPageChange }) {
  if (totalItems <= pageSize && totalPages <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-[var(--surface-border)] bg-[var(--surface-muted)]/30 text-xs text-[var(--text-muted)]">
      <span>
        Showing <strong className="text-[var(--text-main)]">{start}</strong> to{' '}
        <strong className="text-[var(--text-main)]">{end}</strong> of{' '}
        <strong className="text-[var(--text-main)]">{totalItems}</strong> records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] text-[var(--text-main)] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <span className="px-2 font-semibold text-[var(--text-main)] tabular-nums">
          Page {page} / {Math.max(1, totalPages)}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] text-[var(--text-main)] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
