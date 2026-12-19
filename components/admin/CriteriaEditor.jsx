'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { RotateCcw, Save, Sliders, CheckCircle2, AlertTriangle, ArrowLeft } from 'lucide-react';
import {
  PageHeader,
  SurfaceCard,
  ToastBanner,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';

const DESCRIPTIONS = {
  education: 'Degree field relevance, university background, and CGPA or percentage academic standing.',
  skills: 'Direct and synonym matches against the position required and preferred technology stack.',
  projects: 'Hands-on coursework, capstone implementations, GitHub repositories, and portfolio work.',
  experience: 'Previous internships, software roles, freelance delivery, and domain work history.',
  certifications: 'Verified industry certifications, specializations, and completed technical courses.',
};

const DEFAULT_ITEMS = [
  { key: 'education', label: 'Education & Academics', weight: 20, enabled: true },
  { key: 'skills', label: 'Technical Skills & Tools', weight: 30, enabled: true },
  { key: 'projects', label: 'Projects & Coursework', weight: 20, enabled: true },
  { key: 'experience', label: 'Internship / Experience', weight: 20, enabled: true },
  { key: 'certifications', label: 'Certifications & Courses', weight: 10, enabled: true },
];

export default function CriteriaEditor({ position, initialCriteria }) {
  const router = useRouter();
  const [items, setItems] = useState(initialCriteria.items);
  const [threshold, setThreshold] = useState(initialCriteria.autoFlagThreshold ?? 80);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const total = useMemo(() => items.reduce((n, x) => n + Number(x.weight || 0), 0), [items]);
  const invalidWeights = items.some(
    (x) => !Number.isInteger(Number(x.weight)) || x.weight === '' || Number(x.weight) < 0 || Number(x.weight) > 100
  );
  const canSave = !busy && total === 100 && !invalidWeights;

  function update(index, patch) {
    setItems((old) => old.map((item, i) => (i === index ? { ...item, ...patch } : item)));
    setError('');
    setNotice('');
  }

  async function save() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/criteria/${position.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, autoFlagThreshold: Number(threshold) }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Unable to save criteria.');
      setItems(d.criteria.items);
      setThreshold(d.criteria.autoFlagThreshold);
      setNotice(d.message || 'Evaluation criteria saved and existing candidates automatically re-scored.');
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        breadcrumbs={[
          { label: 'Analytics', href: '/admin/dashboard' },
          { label: 'Evaluation Criteria', href: '/admin/criteria' },
          { label: position.title },
        ]}
        title={`Criteria · ${position.title}`}
        description="Configure weighted evaluation rules. Saving automatically recalculates AI match scores for all submitted candidates in this role."
        actions={
          <Link href="/admin/criteria" className={HR_BTN_SECONDARY}>
            <ArrowLeft className="w-4 h-4" />
            <span>All Positions</span>
          </Link>
        }
      />

      {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {notice && <ToastBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      {/* Weight Configuration Card */}
      <SurfaceCard className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--surface-border)]">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg border border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)] flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Scoring Components</h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                All five weights must total exactly 100% before saving.
              </p>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-bold tabular-nums shrink-0 ${
              total === 100
                ? 'border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)]'
                : 'border-[var(--warning-border)] bg-[var(--warning-subtle)] text-[var(--warning-fg)]'
            }`}
          >
            {total === 100 ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>Total: {total}% / 100%</span>
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={item.key}
              className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-4 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-main)]">{item.label}</div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)] leading-relaxed">
                    {DESCRIPTIONS[item.key]}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-main)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.enabled}
                      onChange={(e) => update(index, { enabled: e.target.checked })}
                      className="h-4 w-4 rounded accent-emerald-600 dark:accent-emerald-400"
                    />
                    <span>Enabled</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5">
                    <input
                      aria-label={`${item.label} weight percentage`}
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={item.weight}
                      onChange={(e) =>
                        update(index, {
                          weight:
                            e.target.value === ''
                              ? ''
                              : Math.max(0, Math.min(100, Number(e.target.value))),
                        })
                      }
                      className="w-20 h-9 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-2.5 text-sm font-semibold text-right tabular-nums text-[var(--text-main)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <span className="text-xs font-semibold text-[var(--text-muted)]">%</span>
                  </label>
                </div>
              </div>

              <div className="mt-3 h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-150"
                  style={{ width: `${Math.max(0, Math.min(100, Number(item.weight) || 0))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              setItems(DEFAULT_ITEMS);
              setError('');
              setNotice('');
            }}
            className={`${HR_BTN_SECONDARY} h-8 px-3 text-xs`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset defaults (20/30/20/20/10)</span>
          </button>

          {total !== 100 && (
            <span className="text-xs font-medium text-[var(--warning-fg)]">
              {total < 100 ? `Add ${100 - total}% more to reach 100%.` : `Reduce total by ${total - 100}% to reach 100%.`}
            </span>
          )}
        </div>
      </SurfaceCard>

      {/* Priority Review Threshold Card */}
      <SurfaceCard className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Priority Review Threshold</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Candidates scoring at or above this benchmark are flagged for priority HR review.
            </p>
          </div>
          <div className="rounded-lg border border-[var(--success-border)] bg-[var(--success-subtle)] px-4 py-2 text-2xl font-bold tabular-nums text-[var(--success-fg)] shrink-0">
            {threshold}%
          </div>
        </div>
        <input
          aria-label="Priority flag threshold"
          type="range"
          min="0"
          max="100"
          step="1"
          value={threshold}
          onChange={(e) => setThreshold(Number(e.target.value))}
          className="mt-5 w-full accent-emerald-600 dark:accent-emerald-400"
        />
        <div className="mt-1 flex justify-between text-[11px] text-[var(--text-muted)]">
          <span>0% (No minimum)</span>
          <span>Default: 80%</span>
          <span>100% (Perfect match)</span>
        </div>
      </SurfaceCard>

      {/* Action Footer */}
      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
        <button
          type="button"
          onClick={() => {
            setItems(initialCriteria.items);
            setThreshold(initialCriteria.autoFlagThreshold ?? 80);
            setError('');
            setNotice('');
          }}
          className={HR_BTN_SECONDARY}
        >
          Discard Changes
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-sm font-semibold text-white dark:text-slate-950 disabled:cursor-not-allowed disabled:opacity-45 transition-colors shadow-sm"
        >
          <Save className="w-4 h-4" />
          <span>{busy ? 'Saving & Re-scoring...' : 'Save Criteria'}</span>
        </button>
      </div>
    </div>
  );
}
