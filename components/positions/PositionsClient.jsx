'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, MapPin, Clock, ArrowRight, Sparkles, Users, AlertTriangle } from 'lucide-react';
import PublicNav from '@/components/layout/PublicNav';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import SkillChip from '@/components/ui/SkillChip';
import { getPktDeadlineDiffDays } from '@/lib/utils/timezone';

function getDeadlineWarning(deadline) {
  const diffDays = getPktDeadlineDiffDays(deadline);
  if (diffDays === null) return null;
  if (diffDays < 0) return { label: 'Deadline passed', tone: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' };
  if (diffDays <= 7) return { label: diffDays === 0 ? 'Closes today' : `Closes in ${diffDays}d`, tone: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' };
  return null;
}

export default function PositionsClient({ user, positions = [], initialFilters = {}, embedded = false }) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(initialFilters.q || '');
  const [selectedMode, setSelectedMode] = useState(initialFilters.mode || 'all');
  const [selectedDept, setSelectedDept] = useState(initialFilters.dept || 'all');
  const [selectedDuration, setSelectedDuration] = useState(initialFilters.duration || 'all');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (selectedMode !== 'all') params.set('mode', selectedMode);
    if (selectedDept !== 'all') params.set('dept', selectedDept);
    if (selectedDuration !== 'all') params.set('duration', selectedDuration);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [search, selectedMode, selectedDept, selectedDuration, pathname, router]);

  const departments = useMemo(() => {
    const set = new Set(positions.map((p) => p.department).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [positions]);

  const durations = useMemo(() => {
    const set = new Set(positions.map((p) => p.duration).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [positions]);

  const filteredPositions = useMemo(() => {
    return positions.filter((pos) => {
      // Search
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        pos.title.toLowerCase().includes(q) ||
        pos.department.toLowerCase().includes(q) ||
        (pos.requiredSkills && pos.requiredSkills.some((s) => s.toLowerCase().includes(q)));

      // Work mode
      const matchMode =
        selectedMode === 'all' || pos.workMode?.toLowerCase() === selectedMode.toLowerCase();

      // Department
      const matchDept =
        selectedDept === 'all' || pos.department?.toLowerCase() === selectedDept.toLowerCase();

      // Duration
      const matchDuration =
        selectedDuration === 'all' || pos.duration?.toLowerCase() === selectedDuration.toLowerCase();

      return matchSearch && matchMode && matchDept && matchDuration;
    });
  }, [positions, search, selectedMode, selectedDept, selectedDuration]);

  return (
    <div className={`${embedded ? '' : 'min-h-screen '}flex flex-col bg-[var(--bg-app)] text-[var(--text-main)] transition-colors`}>
      {!embedded && <PublicNav user={user} />}

      <main className={`flex-1 w-full mx-auto space-y-8 ${embedded ? '' : 'max-w-7xl px-4 sm:px-6 lg:px-8 py-8'}`}>
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--surface-border)] pb-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Available Internship Opportunities</span>
            </div>
            <h1 className="text-3xl font-bold font-heading text-[var(--text-main)]">
              Explore Positions
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Discover and apply to open internship roles at SectionSoft matching your background
            </p>
          </div>

          <div className="text-xs text-[var(--text-muted)]">
            Showing <span className="font-bold text-[var(--text-main)]">{filteredPositions.length}</span> positions
          </div>
        </div>

        {/* Filters & Search Bar */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Search input */}
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input
                type="text"
                placeholder="Search by role title, department, or required skill..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-colors"
              />
            </div>

            {/* Duration Filter */}
            <div className="md:col-span-3">
              <select
                aria-label="Filter by duration"
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
              >
                {durations.map((dur) => (
                  <option key={dur} value={dur}>
                    {dur === 'all' ? 'All Durations' : dur}
                  </option>
                ))}
              </select>
            </div>

            {/* Dept Filter */}
            <div className="md:col-span-3">
              <select
                aria-label="Filter by department"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="w-full px-3 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)] capitalize"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d === 'all' ? 'All Departments' : d}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Work Mode Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              ['all', 'All Modes'],
              ['remote', 'Remote'],
              ['hybrid', 'Hybrid'],
              ['on-site', 'On-site'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelectedMode(val)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  selectedMode.toLowerCase() === val
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--surface-border)] hover:text-[var(--text-main)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Positions Cards Grid */}
        {filteredPositions.length === 0 ? (
          <div className="text-center py-16 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] p-8">
            <p className="text-sm font-semibold text-[var(--text-main)]">No matching internships found</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Try relaxing your search terms or filters.</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSearch('');
                setSelectedMode('all');
                setSelectedDept('all');
                setSelectedDuration('all');
              }}
            >
              Clear Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredPositions.map((pos) => {
              const isClosed = pos.status === 'closed';
              const deadlineWarning = getDeadlineWarning(pos.deadline);
              return (
                <div
                  key={pos.id}
                  className="bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-2xl p-6 shadow-soft hover:shadow-card hover:border-[var(--primary)]/40 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold text-[var(--primary)] tracking-wide uppercase">
                          {pos.department}
                        </span>
                        <h2 className="text-lg font-bold font-heading text-[var(--text-main)] leading-snug mt-0.5">
                          {pos.title}
                        </h2>
                      </div>
                      <Badge
                        variant={pos.workMode === 'Remote' ? 'teal' : pos.workMode === 'Hybrid' ? 'purple' : 'default'}
                        size="sm"
                      >
                        {pos.workMode}
                      </Badge>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 leading-relaxed">
                      {pos.description}
                    </p>

                    {/* Metadata tags */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] pt-1">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        <span>{pos.location}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        <span>{pos.duration}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        <span>{pos.openings || 1} {Number(pos.openings || 1) === 1 ? 'opening' : 'openings'}</span>
                      </div>
                      {pos.stipend && (
                        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <span>{pos.stipend}</span>
                        </div>
                      )}
                      {deadlineWarning && (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${deadlineWarning.tone}`}>
                          <AlertTriangle className="w-3 h-3" />
                          {deadlineWarning.label}
                        </span>
                      )}
                    </div>

                    {/* Required Skills Chips */}
                    {pos.requiredSkills && pos.requiredSkills.length > 0 && (
                      <div className="pt-2">
                        <div className="text-[10px] font-bold text-[var(--text-subtle)] uppercase tracking-wider mb-1.5">
                          Required Skills:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {pos.requiredSkills.slice(0, 5).map((skill) => (
                            <SkillChip key={skill} name={skill} />
                          ))}
                          {pos.requiredSkills.length > 5 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
                              +{pos.requiredSkills.length - 5} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[var(--surface-border)] flex items-center justify-between gap-3">
                    <div className="text-[11px] text-[var(--text-subtle)]">
                      <span>Deadline: </span>
                      <span className="font-semibold text-[var(--text-main)]">{pos.deadline}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link href={`/positions/${pos.id}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>

                      {isClosed ? (
                        <Button variant="outline" size="sm" disabled>
                          Closed
                        </Button>
                      ) : (
                        <Link href={`/apply/${pos.id}`} prefetch={false}>
                          <Button variant="primary" size="sm" iconTrailing={ArrowRight}>
                            Apply Now
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
