import React from 'react';
import { Inbox } from 'lucide-react';
import Button from './Button';

export default function EmptyState({
  title = 'No items found',
  description = 'There are no records matching your current filter criteria.',
  icon: Icon = Inbox,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-12 text-center bg-[var(--surface-card)] rounded-2xl border border-dashed border-[var(--surface-border)] ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-[var(--surface-muted)] text-[var(--text-muted)] flex items-center justify-center mb-4 shadow-sm border border-[var(--surface-border)]">
        <Icon className="w-7 h-7" />
      </div>

      <h3 className="text-base font-semibold font-heading text-[var(--text-main)]">
        {title}
      </h3>

      <p className="text-xs text-[var(--text-muted)] max-w-sm mt-1.5 leading-relaxed">
        {description}
      </p>

      {actionLabel && onAction && (
        <div className="mt-5">
          <Button variant="primary" size="sm" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
