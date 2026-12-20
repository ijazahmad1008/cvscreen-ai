'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BookmarkCheck,
  CalendarDays,
  CheckCheck,
  Search,
  ArrowUpRight,
  CalendarPlus,
  Users,
} from 'lucide-react';
import AvatarInitials from '@/components/ui/AvatarInitials';
import {
  PageHeader,
  KpiCard,
  SurfaceCard,
  HrStatusBadge,
  AiScoreIndicator,
  EmptyPanel,
  HR_INPUT_CLASS,
  HR_BTN_PRIMARY,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';
import { getCandidateScore, formatShortDate } from '@/lib/constants/recruitmentStatus';

const STAGE_TABS = [
  { key: 'all', label: 'All Progressing' },
  { key: 'shortlisted', label: 'Shortlisted' },
  { key: 'interview', label: 'Interview' },
  { key: 'selected', label: 'Hired' },
];

export default function ShortlistedClient({ rows = [] }) {
  const [stage, setStage] = useState('all');
  const [q, setQ] = useState('');

  const shortlistedCount = rows.filter((x) => x.status === 'shortlisted').length;
  const interviewCount = rows.filter((x) => x.status === 'interview').length;
  const hiredCount = rows.filter((x) => x.status === 'selected').length;

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((a) => {
      const hay = `${a.personal?.name || ''} ${a.personal?.email || ''} ${a.position?.title || ''}`.toLowerCase();
      return (stage === 'all' || a.status === stage) && (!query || hay.includes(query));
    });
  }, [rows, stage, q]);

  const countFor = (key) => (key === 'all' ? rows.length : rows.filter((r) => r.status === key).length);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Shortlisted' }]}
        title="Shortlisted Candidates"
        description="Track high-priority candidates progressing through shortlisting, technical interviews, and final hire decisions."
        actions={
          <Link href="/admin/interviews" className={HR_BTN_PRIMARY}>
            <CalendarPlus className="w-4 h-4" />
            <span>Schedule Interview</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard label="Shortlisted" value={shortlistedCount} icon={BookmarkCheck} tone="success" />
        <KpiCard label="In Interview Stage" value={interviewCount} icon={CalendarDays} tone="primary" />
        <KpiCard label="Hired" value={hiredCount} icon={CheckCheck} tone="purple" />
      </div>

      {/* Stage Filter Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--surface-border)] pb-2">
        <div role="tablist" aria-label="Filter shortlisted stage" className="flex flex-nowrap overflow-x-auto no-scrollbar gap-1">
          {STAGE_TABS.map((t) => {
            const active = stage === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStage(t.key)}
                className={`inline-flex items-center gap-2 px-3 py-2 text-[13px] font-semibold whitespace-nowrap rounded-lg transition-colors ${
                  active
                    ? 'bg-[var(--primary-subtle)] text-[var(--primary-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <span>{t.label}</span>
                <span className="rounded bg-[var(--surface-card)] border border-[var(--surface-border)] px-1.5 py-0.2 text-[11px] tabular-nums">
                  {countFor(t.key)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search shortlisted candidates"
            placeholder="Search candidates..."
            className={`${HR_INPUT_CLASS} h-9 pl-9 text-xs`}
          />
        </div>
      </div>

      <SurfaceCard className="overflow-hidden">
        {visible.length === 0 ? (
          <EmptyPanel
            icon={BookmarkCheck}
            title={rows.length === 0 ? 'No candidates shortlisted yet' : 'No candidates in this stage'}
            description={
              rows.length === 0
                ? 'Review incoming applicants in the Candidates directory and shortlist strong matches to begin scheduling interviews.'
                : 'Switch tabs or clear your search term to view other progressing candidates.'
            }
            action={
              <Link href="/admin/candidates" className={HR_BTN_PRIMARY}>
                <Users className="w-4 h-4" />
                <span>Browse All Candidates</span>
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] responsive-data-table">
              <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Position</th>
                  <th className="px-4 py-3">AI Match</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {visible.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--surface-muted)]/40 transition-colors">
                    <td data-label="Candidate" className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AvatarInitials name={a.personal?.name || 'Candidate'} size="sm" />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/candidates/${a.id}`}
                            className="font-semibold text-[var(--text-main)] hover:text-[var(--primary-text)] truncate block"
                          >
                            {a.personal?.name || 'Unnamed'}
                          </Link>
                          <p className="text-xs text-[var(--text-muted)] truncate">{a.personal?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Position" className="px-4 py-3.5 font-medium text-[var(--text-main)]">
                      {a.position?.title || 'N/A'}
                    </td>
                    <td data-label="AI Match" className="px-4 py-3.5">
                      <AiScoreIndicator score={getCandidateScore(a)} showBar={false} />
                    </td>
                    <td data-label="Stage" className="px-4 py-3.5">
                      <HrStatusBadge status={a.status} />
                    </td>
                    <td data-label="Updated" className="px-4 py-3.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {formatShortDate(a.updatedAt || a.submittedAt)}
                    </td>
                    <td data-label="Actions" className="px-4 py-3.5 sm:text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href="/admin/interviews"
                          className={`${HR_BTN_SECONDARY} h-8 px-2.5 text-xs`}
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-[var(--primary-text)]" />
                          <span className="hidden xl:inline">Interview</span>
                        </Link>
                        <Link
                          href={`/admin/candidates/${a.id}`}
                          className="inline-flex items-center gap-1 h-8 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] px-3 text-xs font-semibold text-[var(--text-main)] transition-colors"
                        >
                          <span>Dossier</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
