'use client';

import React from 'react';
import { X } from 'lucide-react';

export default function SkillChip({
  name,
  count,
  variant = 'default',
  onRemove,
  className = '',
}) {
  const variants = {
    default: 'bg-[var(--surface-muted)] text-[var(--text-main)] border-[var(--surface-border)] hover:border-[var(--primary)]/40',
    primary: 'bg-[var(--primary-subtle)] text-[var(--primary)] border-[var(--primary-border)]',
    teal: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
        variants[variant] || variants.default
      } ${className}`}
    >
      <span>{name}</span>
      {count !== undefined && (
        <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/5 dark:bg-white/10 font-semibold opacity-80">
          {count}
        </span>
      )}
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(name);
          }}
          className="hover:text-red-500 rounded-full p-0.5 ml-0.5 focus:outline-none"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  );
}
