'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Pencil,
  Copy,
  XCircle,
  CheckCircle2,
  Trash2,
  SlidersHorizontal,
  Users,
  MapPin,
  CalendarDays,
  Clock,
  Banknote,
  Briefcase,
  FileEdit,
  X,
} from 'lucide-react';
import {
  PageHeader,
  KpiCard,
  SurfaceCard,
  HrStatusBadge,
  ToastBanner,
  EmptyPanel,
  ConfirmDialog,
  ActionMenu,
  HR_INPUT_CLASS,
  HR_TEXTAREA_CLASS,
  HR_BTN_PRIMARY,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';
import { formatShortDate } from '@/lib/constants/recruitmentStatus';

const BLANK_FORM = {
  title: '',
  department: 'Engineering',
  location: '',
  workMode: 'Hybrid',
  duration: '',
  timing: '',
  openings: 1,
  deadline: '',
  stipend: '',
  description: '',
  responsibilities: '',
  eligibility: '',
  requiredSkills: [],
  preferredSkills: [],
  status: 'draft',
};

const DEPARTMENTS = [
  'Engineering',
  'Data Science',
  'Analytics',
  'DevOps',
  'IT Security',
  'Product Design',
  'Product',
  'Design',
  'Marketing',
  'Human Resources',
  'Operations',
  'Finance',
  'Other',
];

function SkillTagInput({ label, helperText, value = [], onChange, placeholder }) {
  const [draft, setDraft] = useState('');

  const addTags = (raw) => {
    const incoming = String(raw)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!incoming.length) return;
    const next = [...value];
    for (const tag of incoming) {
      if (!next.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
        next.push(tag);
      }
    }
    onChange(next);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (draft.trim()) {
        addTags(draft);
        setDraft('');
      }
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--text-main)]">{label}</span>
        {helperText && <span className="text-[11px] text-[var(--text-muted)]">{helperText}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 min-h-[42px] rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-2.5 py-1.5 transition-colors focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/20">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-main)]"
          >
            <span>{tag}</span>
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(value.filter((item) => item !== tag))}
              className="text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (draft.trim()) {
              addTags(draft);
              setDraft('');
            }
          }}
          placeholder={value.length ? 'Type skill and press Enter...' : placeholder}
          className="min-w-[160px] flex-1 bg-transparent px-1 py-1 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] outline-none"
        />
      </div>
    </div>
  );
}

export default function PositionsManager({ initialPositions = [], applicantCounts = {} }) {
  const [items, setItems] = useState(initialPositions);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    if (!edit) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) setEdit(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [edit, busy]);

  const departments = useMemo(
    () => [...new Set(items.map((p) => p.department).filter(Boolean))],
    [items]
  );

  const visible = useMemo(
    () =>
      items.filter((p) => {
        const query = q.trim().toLowerCase();
        return (
          (statusFilter === 'all' || p.status === statusFilter) &&
          (deptFilter === 'all' || p.department === deptFilter) &&
          (!query ||
            `${p.title} ${p.department} ${p.location} ${p.workMode}`
              .toLowerCase()
              .includes(query))
        );
      }),
    [items, q, statusFilter, deptFilter]
  );

  const openCreate = () => {
    setEdit('new');
    setForm(BLANK_FORM);
    setError('');
  };

  const openEdit = (p) => {
    setEdit(p.id);
    setForm({
      ...BLANK_FORM,
      ...p,
      requiredSkills: Array.isArray(p.requiredSkills) ? p.requiredSkills : [],
      preferredSkills: Array.isArray(p.preferredSkills) ? p.preferredSkills : [],
    });
    setError('');
  };

  async function save(status) {
    setBusy(true);
    setError('');
    try {
      const payload = {
        ...form,
        status,
        openings: Number(form.openings),
        requiredSkills: Array.isArray(form.requiredSkills) ? form.requiredSkills : [],
        preferredSkills: Array.isArray(form.preferredSkills) ? form.preferredSkills : [],
      };
      const res = await fetch(edit === 'new' ? '/api/admin/positions' : `/api/admin/positions/${edit}`, {
        method: edit === 'new' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Unable to save position.');
      setItems((old) =>
        edit === 'new' ? [d.position, ...old] : old.map((p) => (p.id === edit ? d.position : p))
      );
      setEdit(null);
      setNotice(status === 'open' ? 'Position published and visible to applicants.' : 'Position saved as draft.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function mutatePosition(id, method, body) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/positions/${id}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Position action failed.');
      setItems((old) =>
        method === 'DELETE'
          ? old.filter((p) => p.id !== id)
          : old.map((p) => (p.id === id ? d.position : p))
      );
      setNotice(
        method === 'DELETE'
          ? 'Position permanently deleted.'
          : body?.status === 'closed'
          ? 'Position closed to new applications.'
          : 'Position reopened for applications.'
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  }

  async function duplicate(p) {
    const { id, createdAt, updatedAt, ...copy } = p;
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/positions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...copy, title: `${p.title} (Copy)`, status: 'draft' }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not duplicate position.');
      setItems((old) => [d.position, ...old]);
      setNotice(`Created draft copy "${d.position.title}".`);
    } catch (e) {
      setError(e.message);
    }
  }

  const openCount = items.filter((p) => p.status === 'open').length;
  const draftCount = items.filter((p) => p.status === 'draft').length;
  const closedCount = items.filter((p) => p.status === 'closed').length;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Positions' }]}
        title="Positions Management"
        description="Create, configure, publish, and oversee internship openings and evaluation rubrics."
        actions={
          <button type="button" onClick={openCreate} className={HR_BTN_PRIMARY}>
            <Plus className="w-4 h-4" />
            <span>Create Position</span>
          </button>
        }
      />

      {notice && <ToastBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}
      {error && !edit && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Positions" value={items.length} icon={Briefcase} tone="primary" />
        <KpiCard label="Open Roles" value={openCount} icon={CheckCircle2} tone="success" />
        <KpiCard label="Drafts" value={draftCount} icon={FileEdit} tone="warning" />
        <KpiCard label="Closed Roles" value={closedCount} icon={XCircle} tone="neutral" />
      </div>

      {/* Filter Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="relative sm:col-span-6">
          <Search
            className="w-4 h-4 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search positions"
            placeholder="Search by job title, department, or location..."
            className={`${HR_INPUT_CLASS} pl-9`}
          />
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={HR_INPUT_CLASS}
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by department"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className={HR_INPUT_CLASS}
          >
            <option value="all">All departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Position Cards */}
      {visible.length === 0 ? (
        <SurfaceCard>
          <EmptyPanel
            icon={Briefcase}
            title="No positions match your filters"
            description="Adjust your search filters or create a new internship position to begin receiving applications."
            action={
              <button type="button" onClick={openCreate} className={HR_BTN_PRIMARY}>
                <Plus className="w-4 h-4" />
                <span>Create Position</span>
              </button>
            }
          />
        </SurfaceCard>
      ) : (
        <div className="space-y-3">
          {visible.map((p) => {
            const count = applicantCounts[p.id] || 0;
            const secondaryMenu = [
              { label: 'Duplicate as Draft', icon: Copy, onClick: () => duplicate(p) },
              p.status === 'closed'
                ? {
                    label: 'Reopen Position',
                    icon: CheckCircle2,
                    onClick: () => mutatePosition(p.id, 'PATCH', { status: 'open' }),
                  }
                : {
                    label: 'Close Position',
                    icon: XCircle,
                    onClick: () => mutatePosition(p.id, 'PATCH', { status: 'closed' }),
                  },
              {
                label: 'Delete Position',
                icon: Trash2,
                danger: true,
                onClick: () => setDeleteTarget(p),
              },
            ];

            return (
              <SurfaceCard key={p.id} className="p-5 hover:border-[var(--primary)]/40 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)]">{p.title}</h2>
                      <HrStatusBadge status={p.status} kind="position" />
                      <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                        {p.department || 'General'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                        <span>
                          {p.location || 'Unspecified'} · <strong className="text-[var(--text-main)] font-medium">{p.workMode || 'Hybrid'}</strong>
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                        <span>
                          <strong className="text-[var(--text-main)] font-semibold">{count}</strong> applicant{count === 1 ? '' : 's'} · {p.openings || 1} opening{(p.openings || 1) === 1 ? '' : 's'}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                        <span>Deadline: {formatShortDate(p.deadline)}</span>
                      </span>
                      {p.stipend && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--success-fg)]">
                          <Banknote className="w-3.5 h-3.5 shrink-0" />
                          <span>{p.stipend}</span>
                        </span>
                      )}
                      {p.duration && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                          <span>{p.duration}{p.timing ? ` · ${p.timing}` : ''}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean Priority Actions + Contextual Overflow Menu (Zero Wrapping Clutter) */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--surface-border)]">
                    <Link
                      href={`/admin/criteria/${p.id}`}
                      className={`${HR_BTN_SECONDARY} h-8 px-3 text-xs font-semibold`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--primary-text)]" />
                      <span>Criteria</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className={`${HR_BTN_SECONDARY} h-8 px-3 text-xs font-semibold`}
                    >
                      <Pencil className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span>Edit</span>
                    </button>
                    <ActionMenu items={secondaryMenu} label={`More actions for ${p.title}`} />
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Enterprise Create / Edit Position Modal (Sticky Header + Independently Scrollable Body + Sticky Footer) */}
      {edit && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setEdit(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="position-modal-title"
            className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-2xl overflow-hidden"
          >
            {/* Sticky Modal Header */}
            <header className="flex items-center justify-between gap-4 border-b border-[var(--surface-border)] px-5 py-4 shrink-0 bg-[var(--surface-card)]">
              <div>
                <h2 id="position-modal-title" className="text-lg font-semibold text-[var(--text-main)]">
                  {edit === 'new' ? 'Create New Position' : 'Edit Position Details'}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Fields marked with <span className="text-[var(--danger)] font-bold">*</span> are required before publishing.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                disabled={busy}
                onClick={() => setEdit(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--surface-border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)]"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            {/* Independently Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Position Title <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Software Engineering Intern"
                    className={HR_INPUT_CLASS}
                    value={form.title || ''}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Department <span className="text-[var(--danger)]">*</span>
                  </span>
                  <select
                    className={HR_INPUT_CLASS}
                    value={form.department}
                    onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Location <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Islamabad, Pakistan"
                    className={HR_INPUT_CLASS}
                    value={form.location || ''}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Work Mode <span className="text-[var(--danger)]">*</span>
                  </span>
                  <select
                    className={HR_INPUT_CLASS}
                    value={form.workMode}
                    onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value }))}
                  >
                    {['On-site', 'Hybrid', 'Remote'].map((mode) => (
                      <option key={mode} value={mode}>
                        {mode}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Duration <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. 3 Months"
                    className={HR_INPUT_CLASS}
                    value={form.duration || ''}
                    onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Application Deadline <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    type="date"
                    className={HR_INPUT_CLASS}
                    value={form.deadline || ''}
                    onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Openings <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    className={HR_INPUT_CLASS}
                    value={form.openings}
                    onChange={(e) => setForm((f) => ({ ...f, openings: e.target.value }))}
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Monthly Stipend / Compensation
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. PKR 35,000 / month"
                    className={HR_INPUT_CLASS}
                    value={form.stipend || ''}
                    onChange={(e) => setForm((f) => ({ ...f, stipend: e.target.value }))}
                  />
                </label>

                <label className="space-y-1.5 sm:col-span-2">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Working Hours / Schedule
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Mon-Fri, 9:00 AM - 5:00 PM PKT"
                    className={HR_INPUT_CLASS}
                    value={form.timing || ''}
                    onChange={(e) => setForm((f) => ({ ...f, timing: e.target.value }))}
                  />
                </label>
              </div>

              <div className="space-y-4 pt-2 border-t border-[var(--surface-border)]">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Role Description <span className="text-[var(--danger)]">*</span>
                  </span>
                  <textarea
                    rows={3}
                    placeholder="Summarize what the intern will build and learn in this role..."
                    className={HR_TEXTAREA_CLASS}
                    value={form.description || ''}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--text-main)]">
                      Key Responsibilities
                    </span>
                    <textarea
                      rows={3}
                      placeholder="List main tasks and deliverables..."
                      className={HR_TEXTAREA_CLASS}
                      value={form.responsibilities || ''}
                      onChange={(e) => setForm((f) => ({ ...f, responsibilities: e.target.value }))}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--text-main)]">
                      Academic &amp; Role Eligibility
                    </span>
                    <textarea
                      rows={3}
                      placeholder="Degree level, semester standing, or portfolio expectations..."
                      className={HR_TEXTAREA_CLASS}
                      value={form.eligibility || ''}
                      onChange={(e) => setForm((f) => ({ ...f, eligibility: e.target.value }))}
                    />
                  </label>
                </div>

                <SkillTagInput
                  label="Required Skills"
                  helperText="Press Enter or comma to add"
                  value={form.requiredSkills || []}
                  onChange={(skills) => setForm((f) => ({ ...f, requiredSkills: skills }))}
                  placeholder="JavaScript, React, SQL..."
                />

                <SkillTagInput
                  label="Preferred Skills"
                  helperText="Optional nice-to-have stack"
                  value={form.preferredSkills || []}
                  onChange={(skills) => setForm((f) => ({ ...f, preferredSkills: skills }))}
                  placeholder="TypeScript, Docker, AWS..."
                />
              </div>
            </div>

            {/* Sticky Modal Footer */}
            <footer className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 border-t border-[var(--surface-border)] bg-[var(--surface-muted)]/50 px-5 py-3.5 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={() => setEdit(null)}
                className={HR_BTN_SECONDARY}
              >
                Cancel
              </button>
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save('draft')}
                  className={HR_BTN_SECONDARY}
                >
                  {busy ? 'Saving...' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save('open')}
                  className={HR_BTN_PRIMARY}
                >
                  {busy ? 'Publishing...' : 'Publish Position'}
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title || 'this position'}"?`}
        description={
          (applicantCounts[deleteTarget?.id] || 0) > 0
            ? `This position currently has ${applicantCounts[deleteTarget?.id]} applicant record(s). Deleting it removes the position permanently.`
            : 'This position will be permanently removed from the recruitment portal. This action cannot be undone.'
        }
        confirmLabel="Delete Position"
        variant="danger"
        busy={busy}
        onConfirm={() => mutatePosition(deleteTarget.id, 'DELETE')}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
