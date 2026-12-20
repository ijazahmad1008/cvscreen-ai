'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';

/** Compact previous / next page navigation for any header. */
export default function HistoryNav({ className = '' }) {
  const router = useRouter();
  const buttonClass =
    'inline-flex h-8 w-8 items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)] transition-colors disabled:opacity-40';

  return (
    <div
      className={`inline-flex items-center overflow-hidden rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-sm ${className}`}
      role="group"
      aria-label="Page history navigation"
    >
      <button type="button" onClick={() => router.back()} className={buttonClass} aria-label="Go to previous page" title="Previous page">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="h-5 w-px bg-[var(--surface-border)]" aria-hidden="true" />
      <button type="button" onClick={() => router.forward()} className={buttonClass} aria-label="Go to next page" title="Next page">
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
