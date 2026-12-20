'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  Download,
  Users,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  BookmarkCheck,
  XCircle,
  RefreshCw,
  Info,
  X,
  Briefcase,
  MapPin,
  ChevronLeft,
} from 'lucide-react';
import {
  PageHeader,
  SurfaceCard,
  HrStatusBadge,
  AiScoreIndicator,
  ToastBanner,
  EmptyPanel,
  DataSkeleton,
  ConfirmDialog,
  PaginationBar,
  HR_INPUT_CLASS,
  HR_BTN_PRIMARY,
  HR_BTN_SECONDARY,
  HR_BTN_DANGER,
} from '@/components/admin/AdminUI';
import {
  getHrStatusLabel,
  getCandidateScore,
  formatShortDate,
} from '@/lib/constants/recruitmentStatus';
import { getPktDateKey } from '@/lib/utils/timezone';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'in_review', label: 'In Review' },
  { key: 'shortlisted', label: 'Shortlisted' },
  { key: 'interview', label: 'Interview' },
  { key: 'selected', label: 'Hired' },
  { key: 'rejected', label: 'Rejected' },
];

const REJECTION_REASONS = [
  'Skills mismatch',
  'Insufficient experience',
  'Academic requirements not met',
  'Position filled',
  'Other',
];

const PAGE_SIZE = 10;

export default function CandidatesDirectory({
  initialCandidates = [],
  positions = [],
  initialQuery = '',
  initialStatus = 'all',
}) {
  const router = useRouter();
  const validTab = STATUS_TABS.some((t) => t.key === initialStatus) ? initialStatus : 'all';

  const [rows, setRows] = useState(initialCandidates);
  const [tab, setTab] = useState(validTab);
  const [q, setQ] = useState(initialQuery);
  const [selected, setSelected] = useState([]);
  const [filters, setFilters] = useState({
    position: '',
    university: '',
    min: '',
    max: '',
    from: '',
    to: '',
  });
  const [drawer, setDrawer] = useState(false);
  const [reason, setReason] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  // Position-first browsing: land on the positions grid unless a search/status link was followed.
  const [browsePositions, setBrowsePositions] = useState(!initialQuery && validTab === 'all');

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/admin/candidates', { cache: 'no-store' });
      if (!r.ok) throw new Error('Could not reload candidate records.');
      const d = await r.json();
      setRows(Array.isArray(d.candidates) ? d.candidates : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function toggleSort(column) {
    if (sortBy === column) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir(column === 'name' || column === 'position' ? 'asc' : 'desc');
    }
    setPage(1);
  }

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = rows.filter((a) => {
      const score = getCandidateScore(a) ?? 0;
      const hay = [
        a.personal?.name,
        a.personal?.email,
        a.trackingId,
        a.position?.title,
        ...(a.skills || []),
      ]
        .join(' ')
        .toLowerCase();

      const statusMatch =
        tab === 'all'
          ? true
          : tab === 'in_review'
          ? a.status === 'in_review' || a.status === 'ai_screening'
          : a.status === tab;

      const submittedDay = getPktDateKey(a.submittedAt || a.createdAt);

      return (
        statusMatch &&
        (!query || hay.includes(query)) &&
        (!filters.position || String(a.positionId) === filters.position) &&
        (!filters.university || a.education?.university === filters.university) &&
        (filters.min === '' || score >= Number(filters.min)) &&
        (filters.max === '' || score <= Number(filters.max)) &&
        (!filters.from || (submittedDay && submittedDay >= filters.from)) &&
        (!filters.to || (submittedDay && submittedDay <= filters.to))
      );
    });

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return String(a.personal?.name || '').localeCompare(String(b.personal?.name || '')) * dir;
      }
      if (sortBy === 'position') {
        return String(a.position?.title || '').localeCompare(String(b.position?.title || '')) * dir;
      }
      if (sortBy === 'score') {
        return ((getCandidateScore(a) ?? -1) - (getCandidateScore(b) ?? -1)) * dir;
      }
      if (sortBy === 'status') {
        return getHrStatusLabel(a.status).localeCompare(getHrStatusLabel(b.status)) * dir;
      }
      return (
        (new Date(a.submittedAt || a.createdAt || 0).getTime() -
          new Date(b.submittedAt || b.createdAt || 0).getTime()) *
        dir
      );
    });
  }, [rows, tab, q, filters, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage]
  );

  const countForTab = (key) => {
    if (key === 'all') return rows.length;
    if (key === 'in_review') return rows.filter((a) => a.status === 'in_review' || a.status === 'ai_screening').length;
    return rows.filter((a) => a.status === key).length;
  };

  async function executeBulk(action) {
    if (!selected.length) return;
    setBusyAction(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/candidates/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selected, action, reason }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Bulk operation failed.');

      if (action === 'export') {
        const cols = ['name', 'email', 'position', 'status', 'ai_score', 'university', 'submittedAt'];
        const data = (d.rows || []).map((a) =>
          [
            a.personal?.name,
            a.personal?.email,
            positions.find((p) => String(p.id) === String(a.positionId))?.title || '',
            getHrStatusLabel(a.status),
            a.screeningScore ?? '',
            a.education?.university || '',
            a.submittedAt || '',
          ]
            .map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"')
            .join(',')
        );
        const blob = new Blob([[cols.join(','), ...data].join('\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `sectionsoft-candidates-${getPktDateKey(new Date())}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        setNotice(`Exported ${selected.length} selected candidate record(s) to CSV.`);
      } else {
        await refresh();
        setNotice(
          action === 'delete'
            ? `Permanently removed ${selected.length} candidate application(s).`
            : `Updated ${selected.length} candidate application(s).`
        );
      }
      setSelected([]);
      setReason('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction(false);
      setConfirmDeleteOpen(false);
    }
  }

  const universities = useMemo(
    () => [...new Set(rows.map((a) => a.education?.university).filter(Boolean))],
    [rows]
  );

  const positionStats = useMemo(
    () =>
      positions.map((p) => {
        const list = rows.filter((a) => String(a.positionId) === String(p.id));
        return {
          ...p,
          candidateCount: list.length,
          pendingCount: list.filter((a) => ['submitted', 'ai_screening', 'in_review'].includes(a.status)).length,
          progressingCount: list.filter((a) => ['shortlisted', 'interview', 'selected'].includes(a.status)).length,
        };
      }),
    [positions, rows]
  );

  const activePosition =
    positions.find((p) => String(p.id) === String(filters.position)) || null;

  function openPosition(positionId) {
    setFilters((f) => ({ ...f, position: String(positionId) }));
    setBrowsePositions(false);
    setTab('all');
    setPage(1);
    setSelected([]);
  }

  function backToPositions() {
    setFilters((f) => ({ ...f, position: '' }));
    setBrowsePositions(true);
    setPage(1);
    setSelected([]);
  }

  const allPageSelected =
    paginated.length > 0 && paginated.every((item) => selected.includes(item.id));

  function togglePageSelection(checked) {
    if (checked) {
      setSelected((old) => [...new Set([...old, ...paginated.map((a) => a.id)])]);
    } else {
      const pageIds = new Set(paginated.map((a) => a.id));
      setSelected((old) => old.filter((id) => !pageIds.has(id)));
    }
  }

  const renderSortIcon = (col) => {
    if (sortBy !== col) return <ArrowUpDown className="w-3.5 h-3.5 opacity-50" aria-hidden="true" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[var(--primary-text)]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[var(--primary-text)]" aria-hidden="true" />
    );
  };

  /* Position-first browse view: pick a job position, then see its candidates. */
  if (browsePositions && !filters.position) {
    return (
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Candidates' }]}
          title="Candidates by Position"
          description="Pick a job position to review every candidate who applied for it."
          actions={
            <button type="button" onClick={refresh} disabled={loading} className={HR_BTN_SECONDARY}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          }
        />

        {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {positionStats.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => openPosition(p.id)}
              className="group flex flex-col justify-between gap-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 text-left shadow-soft transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--surface-muted)]/40"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--primary-border)] bg-[var(--primary-subtle)] text-[var(--primary-text)]">
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    String(p.status || 'open').toLowerCase() === 'open'
                      ? 'bg-[var(--success-subtle)] text-[var(--success-fg)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                  }`}
                >
                  {p.status || 'open'}
                </span>
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-[var(--text-main)] group-hover:text-[var(--primary-text)]">
                  {p.title}
                </h2>
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-[var(--text-muted)]">
                  {p.department && <span className="truncate">{p.department}</span>}
                  {p.department && p.location && <span aria-hidden="true">·</span>}
                  {p.location && (
                    <span className="inline-flex min-w-0 items-center gap-0.5 truncate">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{p.location}</span>
                    </span>
                  )}
                  {!p.department && !p.location && <span>No department set</span>}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--surface-border)] pt-3 text-xs">
                <span className="font-semibold text-[var(--text-main)]">
                  {p.candidateCount} candidate{p.candidateCount === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-2 text-[var(--text-muted)]">
                  {p.pendingCount > 0 && <span>{p.pendingCount} pending</span>}
                  {p.progressingCount > 0 && <span>{p.progressingCount} progressing</span>}
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </button>
          ))}

          <button
            type="button"
            onClick={() => setBrowsePositions(false)}
            className="group flex flex-col justify-between gap-4 rounded-xl border border-dashed border-[var(--surface-border)] bg-[var(--surface-card)] p-5 text-left shadow-soft transition-colors hover:border-[var(--primary)]/50 hover:bg-[var(--surface-muted)]/40"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-muted)]">
                <Users className="h-5 w-5" aria-hidden="true" />
              </span>
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--text-main)] group-hover:text-[var(--primary-text)]">
                All Candidates
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Review every application across all positions
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-[var(--surface-border)] pt-3 text-xs">
              <span className="font-semibold text-[var(--text-main)]">
                {rows.length} candidate{rows.length === 1 ? '' : 's'}
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={
          activePosition
            ? [
                { label: 'Recruitment', href: '/admin/dashboard' },
                { label: 'Candidates', href: '/admin/candidates' },
                { label: activePosition.title },
              ]
            : [{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Candidates' }]
        }
        title={activePosition ? activePosition.title : 'Candidate Management'}
        description={
          activePosition
            ? `All candidates who applied for this position${activePosition.department ? ` (${activePosition.department})` : ''}.`
            : 'Search, filter, compare advisory AI match scores, and manage candidates through every hiring stage.'
        }
        actions={
          <>
            {activePosition && (
              <button type="button" onClick={backToPositions} className={HR_BTN_SECONDARY}>
                <ChevronLeft className="w-4 h-4" />
                <span>All Positions</span>
              </button>
            )}
            <button type="button" onClick={refresh} disabled={loading} className={HR_BTN_SECONDARY}>
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </>
        }
      />

      {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {notice && <ToastBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      {/* Status Stage Tabs */}
      <div
        role="tablist"
        aria-label="Filter candidates by recruitment stage"
        className="flex flex-nowrap overflow-x-auto no-scrollbar gap-1 border-b border-[var(--surface-border)]"
      >
        {STATUS_TABS.map((t) => {
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setTab(t.key);
                setPage(1);
                setSelected([]);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                isActive
                  ? 'border-[var(--primary)] text-[var(--primary-text)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                  isActive
                    ? 'bg-[var(--primary-subtle)] text-[var(--primary-text)]'
                    : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                }`}
              >
                {countForTab(t.key)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            aria-label="Search candidates by name, email, skill, or tracking ID"
            placeholder="Search candidate name, email, skill, or tracking ID..."
            className={`${HR_INPUT_CLASS} pl-9`}
          />
        </div>

        <button
          type="button"
          onClick={() => setDrawer((v) => !v)}
          aria-expanded={drawer}
          className={`${HR_BTN_SECONDARY} h-10 ${
            activeFilterCount > 0 ? 'border-[var(--primary)] text-[var(--primary-text)] bg-[var(--primary-subtle)]' : ''
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-[var(--primary)] text-white px-1.5 py-0.2 text-[11px] font-bold">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Advanced Filters Drawer */}
      {drawer && (
        <SurfaceCard className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Advanced Filters
            </h2>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilters({ position: '', university: '', min: '', max: '', from: '', to: '' });
                  setPage(1);
                }}
                className="text-xs font-semibold text-[var(--primary-text)] hover:underline inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Clear all filters
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <label className="space-y-1 text-xs font-medium text-[var(--text-muted)]">
              <span>Position</span>
              <select
                value={filters.position}
                onChange={(e) => {
                  setFilters({ ...filters, position: e.target.value });
                  setPage(1);
                }}
                className={HR_INPUT_CLASS}
              >
                <option value="">All positions</option>
                {positions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[var(--text-muted)]">
              <span>University</span>
              <select
                value={filters.university}
                onChange={(e) => {
                  setFilters({ ...filters, university: e.target.value });
                  setPage(1);
                }}
                className={HR_INPUT_CLASS}
              >
                <option value="">All universities</option>
                {universities.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs font-medium text-[var(--text-muted)]">
                <span>Min AI Score</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="0"
                  value={filters.min}
                  onChange={(e) => {
                    setFilters({ ...filters, min: e.target.value });
                    setPage(1);
                  }}
                  className={HR_INPUT_CLASS}
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--text-muted)]">
                <span>Max AI Score</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="100"
                  value={filters.max}
                  onChange={(e) => {
                    setFilters({ ...filters, max: e.target.value });
                    setPage(1);
                  }}
                  className={HR_INPUT_CLASS}
                />
              </label>
            </div>

            <label className="space-y-1 text-xs font-medium text-[var(--text-muted)]">
              <span>Applied From</span>
              <input
                type="date"
                value={filters.from}
                onChange={(e) => {
                  setFilters({ ...filters, from: e.target.value });
                  setPage(1);
                }}
                className={HR_INPUT_CLASS}
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-[var(--text-muted)]">
              <span>Applied To</span>
              <input
                type="date"
                value={filters.to}
                onChange={(e) => {
                  setFilters({ ...filters, to: e.target.value });
                  setPage(1);
                }}
                className={HR_INPUT_CLASS}
              />
            </label>
          </div>
        </SurfaceCard>
      )}

      {/* Bulk Action Bar */}
      {selected.length > 0 && (
        <div
          role="region"
          aria-label="Bulk candidate actions"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--primary-border)] bg-[var(--primary-subtle)] px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-[var(--primary-text)]">
              {selected.length} selected
            </span>
            <select
              aria-label="Optional rejection reason for bulk reject"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-9 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-2.5 text-xs text-[var(--text-main)]"
            >
              <option value="">Rejection reason (optional)</option>
              {REJECTION_REASONS.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction}
              onClick={() => executeBulk('shortlist')}
              className={HR_BTN_PRIMARY}
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>Shortlist</span>
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => executeBulk('reject')}
              className={HR_BTN_SECONDARY}
            >
              <XCircle className="w-4 h-4 text-[var(--danger)]" />
              <span>Reject</span>
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => executeBulk('export')}
              className={HR_BTN_SECONDARY}
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={busyAction}
              onClick={() => setConfirmDeleteOpen(true)}
              className={HR_BTN_DANGER}
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* Main ATS Table */}
      <SurfaceCard className="overflow-hidden">
        {loading ? (
          <DataSkeleton rows={6} />
        ) : paginated.length === 0 ? (
          <EmptyPanel
            icon={Users}
            title="No candidates match your criteria"
            description="Adjust your search term, status tab, or advanced filters to see matching candidates."
            action={
              (q || activeFilterCount > 0 || tab !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setQ('');
                    setTab('all');
                    setFilters({ position: '', university: '', min: '', max: '', from: '', to: '' });
                    setPage(1);
                  }}
                  className={HR_BTN_SECONDARY}
                >
                  Reset all filters
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] responsive-data-table">
                <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all candidates on this page"
                        checked={allPageSelected}
                        onChange={(e) => togglePageSelection(e.target.checked)}
                        className="h-4 w-4 rounded border-[var(--surface-border)] accent-[var(--primary)]"
                      />
                    </th>
                    <th className="px-4 py-3" aria-sort={sortBy === 'name' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-main)]"
                      >
                        <span>Candidate</span>
                        {renderSortIcon('name')}
                      </button>
                    </th>
                    <th className="px-4 py-3" aria-sort={sortBy === 'position' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button
                        type="button"
                        onClick={() => toggleSort('position')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-main)]"
                      >
                        <span>Position</span>
                        {renderSortIcon('position')}
                      </button>
                    </th>
                    <th className="px-4 py-3" aria-sort={sortBy === 'score' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button
                        type="button"
                        onClick={() => toggleSort('score')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-main)]"
                      >
                        <span>AI Match</span>
                        {renderSortIcon('score')}
                      </button>
                    </th>
                    <th className="px-4 py-3" aria-sort={sortBy === 'status' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button
                        type="button"
                        onClick={() => toggleSort('status')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-main)]"
                      >
                        <span>Status</span>
                        {renderSortIcon('status')}
                      </button>
                    </th>
                    <th className="px-4 py-3" aria-sort={sortBy === 'date' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button
                        type="button"
                        onClick={() => toggleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-[var(--text-main)]"
                      >
                        <span>Submitted</span>
                        {renderSortIcon('date')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {paginated.map((a) => {
                    const score = getCandidateScore(a);
                    const isChecked = selected.includes(a.id);
                    return (
                      <tr
                        key={a.id}
                        tabIndex={0}
                        onClick={() => router.push(`/admin/candidates/${a.id}`)}
                        onKeyDown={(ev) => {
                          if (ev.key === 'Enter') router.push(`/admin/candidates/${a.id}`);
                        }}
                        className={`relative cursor-pointer transition-all duration-150 hover:z-10 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--primary)] ${
                          isChecked ? 'bg-[var(--primary-subtle)]/60' : 'hover:bg-[var(--surface-muted)]/60'
                        }`}
                      >
                        <td
                          data-label="Select"
                          className="px-4 py-3.5"
                          onClick={(ev) => ev.stopPropagation()}
                          onKeyDown={(ev) => ev.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Select ${a.personal?.name || 'candidate'}`}
                            checked={isChecked}
                            onChange={(e) =>
                              setSelected(
                                e.target.checked
                                  ? [...selected, a.id]
                                  : selected.filter((x) => x !== a.id)
                              )
                            }
                            className="h-4 w-4 rounded border-[var(--surface-border)] accent-[var(--primary)]"
                          />
                        </td>
                        <td data-label="Candidate" className="px-4 py-3.5">
                          <div className="min-w-0">
                            <Link
                              href={`/admin/candidates/${a.id}`}
                              className="font-semibold text-[var(--text-main)] hover:text-[var(--primary-text)] truncate block"
                            >
                              {a.personal?.name || 'Unnamed candidate'}
                            </Link>
                            <p className="text-xs text-[var(--text-muted)] truncate">
                              {a.personal?.email || 'No email'}
                            </p>
                            {Array.isArray(a.skills) && a.skills.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {a.skills.slice(0, 3).map((skill) => (
                                  <span
                                    key={skill}
                                    className="rounded border border-[var(--surface-border)] bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]"
                                  >
                                    {skill}
                                  </span>
                                ))}
                                {a.skills.length > 3 && (
                                  <span className="text-[10px] font-medium text-[var(--text-subtle)] px-1 py-0.5">
                                    +{a.skills.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td data-label="Position" className="px-4 py-3.5">
                          <div className="font-medium text-[var(--text-main)]">
                            {a.position?.title || 'Unassigned'}
                          </div>
                          {a.position?.department && (
                            <div className="text-xs text-[var(--text-muted)]">{a.position.department}</div>
                          )}
                        </td>
                        <td data-label="AI Match" className="px-4 py-3.5">
                          <AiScoreIndicator score={score} showBar={false} />
                        </td>
                        <td data-label="Status" className="px-4 py-3.5">
                          <HrStatusBadge status={a.status} />
                        </td>
                        <td data-label="Submitted" className="px-4 py-3.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {formatShortDate(a.submittedAt || a.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={(p) => {
                setPage(p);
                setSelected([]);
              }}
            />
          </>
        )}
      </SurfaceCard>

      {/* Decision-Support Governance Note */}
      <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Info className="w-3.5 h-3.5 shrink-0 text-[var(--info)]" aria-hidden="true" />
        <span>
          AI match scores are decision-support indicators calculated against each position&apos;s evaluation criteria. SectionSoft HR reviewers make all final hiring decisions.
        </span>
      </p>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={`Delete ${selected.length} candidate application(s)?`}
        description="This permanently removes the selected applications, CV screening scores, notes, and interview records. This action cannot be undone."
        confirmLabel="Permanently Delete"
        variant="danger"
        busy={busyAction}
        onConfirm={() => executeBulk('delete')}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
