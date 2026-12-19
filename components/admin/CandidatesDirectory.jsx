'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  SlidersHorizontal,
  Download,
  Users,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  BookmarkCheck,
  XCircle,
  RefreshCw,
  Info,
  X,
} from 'lucide-react';
import AvatarInitials from '@/components/ui/AvatarInitials';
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

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Candidates' }]}
        title="Candidate Management"
        description="Search, filter, compare advisory AI match scores, and manage candidates through every hiring stage."
        actions={
          <button type="button" onClick={refresh} disabled={loading} className={HR_BTN_SECONDARY}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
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
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {paginated.map((a) => {
                    const score = getCandidateScore(a);
                    const isChecked = selected.includes(a.id);
                    return (
                      <tr
                        key={a.id}
                        className={`transition-colors ${
                          isChecked ? 'bg-[var(--primary-subtle)]/60' : 'hover:bg-[var(--surface-muted)]/40'
                        }`}
                      >
                        <td data-label="Select" className="px-4 py-3.5">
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
                          <div className="flex items-start gap-3 min-w-0">
                            <AvatarInitials name={a.personal?.name || 'Candidate'} size="sm" />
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
                          <AiScoreIndicator score={score} showBar={true} />
                        </td>
                        <td data-label="Status" className="px-4 py-3.5">
                          <HrStatusBadge status={a.status} />
                        </td>
                        <td data-label="Submitted" className="px-4 py-3.5 text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {formatShortDate(a.submittedAt || a.createdAt)}
                        </td>
                        <td data-label="Action" className="px-4 py-3.5 sm:text-right">
                          <Link
                            href={`/admin/candidates/${a.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] transition-colors"
                          >
                            <span>Dossier</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          </Link>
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
