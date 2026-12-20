'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  FileCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Info,
} from 'lucide-react';
import AvatarInitials from '@/components/ui/AvatarInitials';
import {
  PageHeader,
  KpiCard,
  SurfaceCard,
  HrStatusBadge,
  AiScoreIndicator,
  ToastBanner,
  EmptyPanel,
  HR_INPUT_CLASS,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';
import { getCandidateScore, formatShortDate } from '@/lib/constants/recruitmentStatus';

export default function ScreeningResultsClient({ initialRows = [] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [runningId, setRunningId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const deriveStatus = (r) => {
    if (r.screeningStatus) return r.screeningStatus;
    return r.result ? 'completed' : 'pending';
  };

  const counts = useMemo(() => {
    const completed = rows.filter((r) => deriveStatus(r) === 'completed').length;
    const pending = rows.filter((r) => ['pending', 'processing'].includes(deriveStatus(r))).length;
    const failed = rows.filter((r) => deriveStatus(r) === 'failed').length;
    return { total: rows.length, completed, pending, failed };
  }, [rows]);

  const visible = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((r) => {
      const st = deriveStatus(r);
      const hay = `${r.personal?.name || ''} ${r.personal?.email || ''} ${r.position?.title || ''}`.toLowerCase();
      return (statusFilter === 'all' || st === statusFilter) && (!query || hay.includes(query));
    });
  }, [rows, q, statusFilter]);

  async function rerunScreening(applicationId) {
    setRunningId(applicationId);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/admin/screening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not re-run screening.');
      if (data.result?.screening) {
        setRows((old) =>
          old.map((r) =>
            r.id === applicationId
              ? {
                  ...r,
                  screeningStatus: 'completed',
                  screeningScore: data.result.score,
                  result: data.result.screening,
                }
              : r
          )
        );
      }
      setNotice(`AI screening completed (${data.result?.score ?? 0}% advisory match).`);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunningId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Screening Results' }]}
        title="AI Screening Results"
        description="Inspect automated CV extraction scores and processing status across submitted candidates."
      />

      {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {notice && <ToastBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Submitted CVs" value={counts.total} icon={FileCheck} tone="primary" />
        <KpiCard label="Completed" value={counts.completed} icon={CheckCircle2} tone="success" />
        <KpiCard label="Pending / Processing" value={counts.pending} icon={Clock} tone="warning" />
        <KpiCard label="Failed" value={counts.failed} icon={AlertCircle} tone="danger" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="relative sm:col-span-8">
          <Search
            className="w-4 h-4 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search screened candidates"
            placeholder="Search candidate name, email, or position..."
            className={`${HR_INPUT_CLASS} pl-9`}
          />
        </div>
        <div className="sm:col-span-4">
          <select
            aria-label="Filter by screening status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={HR_INPUT_CLASS}
          >
            <option value="all">All screening statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <SurfaceCard className="overflow-hidden">
        {visible.length === 0 ? (
          <EmptyPanel
            icon={FileCheck}
            title="No screening results found"
            description="Submitted candidate applications with uploaded CVs will appear here with their screening scores."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] responsive-data-table">
              <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Position</th>
                  <th className="px-4 py-3">AI Match</th>
                  <th className="px-4 py-3">Screening Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {visible.map((r) => {
                  const score = getCandidateScore(r);
                  const st = deriveStatus(r);
                  return (
                    <tr
                      key={r.id}
                      tabIndex={0}
                      onClick={() => router.push(`/admin/candidates/${r.id}`)}
                      onKeyDown={(ev) => {
                        if (ev.key === 'Enter') router.push(`/admin/candidates/${r.id}`);
                      }}
                      className="relative cursor-pointer transition-all duration-150 hover:z-10 hover:-translate-y-0.5 hover:shadow-md hover:bg-[var(--surface-muted)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--primary)]"
                    >
                      <td data-label="Candidate" className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AvatarInitials name={r.personal?.name || 'Candidate'} size="sm" />
                          <div className="min-w-0">
                            <Link
                              href={`/admin/candidates/${r.id}`}
                              className="font-semibold text-[var(--text-main)] hover:text-[var(--primary-text)] truncate block"
                            >
                              {r.personal?.name || 'Unnamed'}
                            </Link>
                            <p className="text-xs text-[var(--text-muted)] truncate">
                              {r.personal?.email || 'No email'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Position" className="px-4 py-3.5">
                        <div className="font-medium text-[var(--text-main)]">{r.position?.title || 'N/A'}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {formatShortDate(r.result?.screenedAt || r.submittedAt)}
                        </div>
                      </td>
                      <td data-label="AI Match" className="px-4 py-3.5">
                        <AiScoreIndicator score={score} showBar={false} />
                      </td>
                      <td data-label="Status" className="px-4 py-3.5">
                        <HrStatusBadge status={st} kind="screening" />
                      </td>
                      <td
                        data-label="Actions"
                        className="px-4 py-3.5 sm:text-right"
                        onClick={(ev) => ev.stopPropagation()}
                        onKeyDown={(ev) => ev.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {r.cvId && (
                            <button
                              type="button"
                              disabled={runningId === r.id}
                              onClick={() => rerunScreening(r.id)}
                              title="Re-run AI screening against current criteria"
                              className={`${HR_BTN_SECONDARY} h-8 px-2.5 text-xs`}
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${runningId === r.id ? 'animate-spin' : ''}`} />
                              <span className="hidden xl:inline">Re-run</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Info className="w-3.5 h-3.5 shrink-0 text-[var(--info)]" aria-hidden="true" />
        <span>
          Screening scores reflect current position evaluation weights and are advisory only. Adjust weights anytime in{' '}
          <Link href="/admin/criteria" className="font-semibold text-[var(--primary-text)] hover:underline">
            Evaluation Criteria
          </Link>
          .
        </span>
      </p>
    </div>
  );
}
