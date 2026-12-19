'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  BookmarkCheck,
  CalendarDays,
  UserX,
  BriefcaseBusiness,
  CalendarPlus,
  FileBarChart,
  AlertTriangle,
  ArrowUpRight,
  CircleArrowRight,
  MoveRight,
  Activity,
  Users,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import AvatarInitials from '@/components/ui/AvatarInitials';
import {
  PageHeader,
  KpiCard,
  SurfaceCard,
  ChartContainer,
  HrStatusBadge,
  AiScoreIndicator,
  EmptyPanel,
  HR_BTN_PRIMARY,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';
import {
  getHrStatusLabel,
  getCandidateScore,
  formatDateTime,
} from '@/lib/constants/recruitmentStatus';
import {
  getPktDateKey,
  formatPktAxisDate,
  getPktWindowBounds,
} from '@/lib/utils/timezone';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function ExecutiveDashboard({ applications = [], interviews = [], events = [] }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const syncTheme = () => {
      setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
    };
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  // Deterministic PKT (Asia/Karachi) window so SSR & client match 100% and align with Pakistan time
  const { metrics, funnel, daily, topSkills, recentCandidates, activityFeed, urgentQueue, maxDaily } = useMemo(() => {
    const nowMs = Date.now();
    const { start7Ms, prevStartMs, prevEndMs, endNowMs } = getPktWindowBounds(nowMs);

    const inRange = (val, s, e) => {
      const t = new Date(val || 0).getTime();
      return !Number.isNaN(t) && t >= s && t <= e;
    };

    const activeInterviews = interviews.filter((i) => i.status !== 'cancelled');
    const metricDefs = [
      {
        key: 'total',
        label: 'Total Applications',
        value: applications.length,
        icon: FileText,
        tone: 'primary',
        href: '/admin/candidates',
        curr: applications.filter((a) => inRange(a.submittedAt || a.createdAt, start7Ms, endNowMs)).length,
        prev: applications.filter((a) => inRange(a.submittedAt || a.createdAt, prevStartMs, prevEndMs)).length,
        invert: false,
      },
      {
        key: 'shortlisted',
        label: 'Shortlisted Candidates',
        value: applications.filter((a) => a.status === 'shortlisted').length,
        icon: BookmarkCheck,
        tone: 'success',
        href: '/admin/shortlisted',
        curr: events.filter((e) => e.to === 'shortlisted' && inRange(e.createdAt, start7Ms, endNowMs)).length,
        prev: events.filter((e) => e.to === 'shortlisted' && inRange(e.createdAt, prevStartMs, prevEndMs)).length,
        invert: false,
      },
      {
        key: 'interviews',
        label: 'Interviews Scheduled',
        value: activeInterviews.length,
        icon: CalendarDays,
        tone: 'purple',
        href: '/admin/interviews',
        curr: activeInterviews.filter((i) => inRange(i.createdAt || i.date, start7Ms, endNowMs)).length,
        prev: activeInterviews.filter((i) => inRange(i.createdAt || i.date, prevStartMs, prevEndMs)).length,
        invert: false,
      },
      {
        key: 'rejected',
        label: 'Rejected Candidates',
        value: applications.filter((a) => a.status === 'rejected').length,
        icon: UserX,
        tone: 'danger',
        href: '/admin/candidates?status=rejected',
        curr: events.filter((e) => e.to === 'rejected' && inRange(e.createdAt, start7Ms, endNowMs)).length,
        prev: events.filter((e) => e.to === 'rejected' && inRange(e.createdAt, prevStartMs, prevEndMs)).length,
        invert: true,
      },
    ];

    const computedMetrics = metricDefs.map((m) => {
      let trend;
      if (m.prev === 0) {
        trend = {
          value: null,
          label: m.curr > 0 ? `${m.curr} in last 7 days · no prior baseline` : 'No activity in last 14 days',
        };
      } else {
        const pctDiff = Math.round(((m.curr - m.prev) / m.prev) * 100);
        trend = {
          value: pctDiff,
          label: pctDiff === 0 ? 'unchanged vs prior 7 days' : 'vs prior 7 days',
          invertSentiment: m.invert,
        };
      }
      return { ...m, trend };
    });

    // Horizontal Hiring Pipeline Funnel with explicit denominator clarity
    const totalCount = applications.length;
    const screenedCount = applications.filter(
      (a) => a.screening || a.screeningScore != null || ['ai_screening', 'in_review', 'shortlisted', 'interview', 'selected', 'rejected'].includes(a.status)
    ).length;
    const shortlistedCount = applications.filter((a) => ['shortlisted', 'interview', 'selected'].includes(a.status)).length;
    const interviewCount = applications.filter((a) => ['interview', 'selected'].includes(a.status)).length;
    const hiredCount = applications.filter((a) => a.status === 'selected').length;

    const rawFunnel = [
      { name: 'Applied', count: totalCount, color: 'bg-[#2563EB] dark:bg-[#3B82F6]' },
      { name: 'Screened by AI', count: screenedCount, color: 'bg-[#0284C7] dark:bg-[#38BDF8]' },
      { name: 'Shortlisted', count: shortlistedCount, color: 'bg-[#6D28D9] dark:bg-[#8B5CF6]' },
      { name: 'Interview', count: interviewCount, color: 'bg-[#D97706] dark:bg-[#F59E0B]' },
      { name: 'Hired', count: hiredCount, color: 'bg-[#059669] dark:bg-[#10B981]' },
    ];
    const computedFunnel = rawFunnel.map((stage, idx) => {
      const denom = idx === 0 ? totalCount : rawFunnel[idx - 1].count;
      const stageConv = denom > 0 ? Math.round((stage.count / denom) * 100) : 0;
      const totalShare = totalCount > 0 ? Math.round((stage.count / totalCount) * 100) : 0;
      return { ...stage, stageConv, totalShare, prevName: idx > 0 ? rawFunnel[idx - 1].name : null };
    });

    // Daily 7-day screening chart dataset (PKT dates)
    const computedDaily = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start7Ms + i * 86400000);
      const key = getPktDateKey(d);
      return {
        key,
        label: formatPktAxisDate(key),
        shortlisted: events.filter((e) => e.to === 'shortlisted' && getPktDateKey(e.createdAt) === key).length,
        rejected: events.filter((e) => e.to === 'rejected' && getPktDateKey(e.createdAt) === key).length,
      };
    });
    const peak = Math.max(0, ...computedDaily.flatMap((d) => [d.shortlisted, d.rejected]));

    // Top Skills ranked
    const skillMap = {};
    applications.forEach((a) => {
      [...new Set((a.skills || []).map((s) => String(s).trim()).filter(Boolean))].forEach((skill) => {
        skillMap[skill] = (skillMap[skill] || 0) + 1;
      });
    });
    const computedSkills = Object.entries(skillMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    // Recent Candidates
    const computedRecent = [...applications]
      .sort((a, b) => new Date(b.submittedAt || b.createdAt || 0) - new Date(a.submittedAt || a.createdAt || 0))
      .slice(0, 6);

    // Meaningful Activity Feed (filters out unchanged duplicate transitions where from === to)
    const appLookup = new Map(applications.map((a) => [String(a.id), a]));
    const seenKeys = new Set();
    const computedActivity = [...events]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .filter((e) => {
        if (e.from && e.to && String(e.from) === String(e.to)) return false;
        const dedup = `${e.applicationId}|${e.from}|${e.to}|${String(e.createdAt || '').slice(0, 16)}`;
        if (seenKeys.has(dedup)) return false;
        seenKeys.add(dedup);
        return true;
      })
      .slice(0, 7)
      .map((e) => ({
        ...e,
        candidateName: appLookup.get(String(e.applicationId))?.personal?.name || 'Candidate',
      }));

    // Urgent Action Queue (> 48h in submitted/ai_screening/in_review)
    const pendingSince = (a) =>
      events
        .filter((e) => String(e.applicationId) === String(a.id) && e.to === a.status)
        .sort((x, y) => new Date(y.createdAt || 0) - new Date(x.createdAt || 0))[0]?.createdAt ||
      a.submittedAt ||
      a.createdAt ||
      nowMs;

    const computedUrgent = applications
      .filter(
        (a) =>
          ['submitted', 'ai_screening', 'in_review'].includes(a.status) &&
          nowMs - new Date(pendingSince(a)).getTime() > 48 * 3600000
      )
      .map((a) => ({
        ...a,
        hoursPending: Math.max(48, Math.floor((nowMs - new Date(pendingSince(a)).getTime()) / 3600000)),
      }))
      .sort((a, b) => b.hoursPending - a.hoursPending);

    return {
      metrics: computedMetrics,
      funnel: computedFunnel,
      daily: computedDaily,
      topSkills: computedSkills,
      recentCandidates: computedRecent,
      activityFeed: computedActivity,
      urgentQueue: computedUrgent,
      maxDaily: peak,
    };
  }, [applications, interviews, events]);

  const chartData = useMemo(
    () => ({
      labels: daily.map((d) => d.label),
      datasets: [
        {
          label: 'Shortlisted',
          data: daily.map((d) => d.shortlisted),
          backgroundColor: isDark ? '#10B981' : '#059669',
          borderRadius: 6,
          maxBarThickness: 22,
        },
        {
          label: 'Rejected',
          data: daily.map((d) => d.rejected),
          backgroundColor: isDark ? '#F87171' : '#DC2626',
          borderRadius: 6,
          maxBarThickness: 22,
        },
      ],
    }),
    [daily, isDark]
  );

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          align: 'start',
          labels: {
            color: isDark ? '#CBD5E1' : '#475569',
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 14,
            font: { size: 12, weight: '500' },
          },
        },
        tooltip: {
          backgroundColor: isDark ? '#1E293B' : '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          borderColor: isDark ? '#334155' : '#1E293B',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: isDark ? '#94A3B8' : '#64748B',
            font: { size: 11 },
          },
          border: { color: isDark ? '#334155' : '#E2E8F0' },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(4, maxDaily + 1),
          ticks: {
            stepSize: 1,
            precision: 0,
            color: isDark ? '#94A3B8' : '#64748B',
            font: { size: 11 },
          },
          grid: {
            color: isDark ? 'rgba(51, 65, 85, 0.45)' : 'rgba(226, 232, 240, 0.8)',
          },
          border: { display: false },
        },
      },
    }),
    [isDark, maxDaily]
  );

  const maxSkillCount = topSkills[0]?.[1] || 1;

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Overview' }, { label: 'HR Dashboard' }]}
        title="Executive HR Dashboard"
        description="Real-time hiring volume, pipeline conversion, AI screening overview, and priority review queue."
        actions={
          <>
            <Link href="/admin/positions" className={HR_BTN_SECONDARY}>
              <BriefcaseBusiness className="w-4 h-4" />
              <span>Manage Positions</span>
            </Link>
            <Link href="/admin/candidates" className={HR_BTN_PRIMARY}>
              <Users className="w-4 h-4" />
              <span>Review Candidates</span>
            </Link>
          </>
        }
      />

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <KpiCard
            key={m.key}
            label={m.label}
            value={m.value}
            icon={m.icon}
            tone={m.tone}
            trend={m.trend}
            href={m.href}
          />
        ))}
      </div>

      {/* Pipeline Funnel + Screening Chart */}
      <div className="grid gap-5 xl:grid-cols-12">
        <ChartContainer
          title="Hiring Pipeline Funnel"
          subtitle={`Stage conversion relative to previous stage · ${applications.length} total submitted application(s)`}
          action={
            <Link
              href="/admin/candidates"
              className="text-xs font-semibold text-[var(--primary-text)] hover:underline inline-flex items-center gap-1"
            >
              <span>Pipeline table</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          }
          className="xl:col-span-7"
        >
          {/* Horizontal Stage Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-5">
            {funnel.map((stage, idx) => (
              <div
                key={stage.name}
                className="rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] p-3 flex flex-col justify-between"
              >
                <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                  {idx + 1}. {stage.name}
                </span>
                <div className="mt-2 flex items-baseline justify-between gap-1">
                  <span className="text-xl font-bold text-[var(--text-main)] tabular-nums">
                    {stage.count}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--primary-text)] tabular-nums">
                    {stage.totalShare}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Stage Progress Bars */}
          <div className="space-y-3.5">
            {funnel.map((stage, idx) => (
              <div key={stage.name}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-main)]">
                    {stage.name}
                  </span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    <strong className="text-[var(--text-main)]">{stage.count}</strong>
                    {' · '}
                    {idx === 0
                      ? '100% baseline'
                      : `${stage.stageConv}% from ${stage.prevName}`}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${stage.color}`}
                    style={{ width: `${Math.max(stage.count > 0 ? 4 : 0, stage.totalShare)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-[var(--text-muted)]">
            Bar width represents share of total submitted applications (denominator = {applications.length}).
          </p>
        </ChartContainer>

        <ChartContainer
          title="Screening Overview"
          subtitle="Daily shortlist and rejection decisions · last 7 days (PKT)"
          className="xl:col-span-5"
        >
          {maxDaily === 0 ? (
            <EmptyPanel
              icon={BarChart3}
              title="No screening decisions in the last 7 days"
              description="Shortlist or reject candidate applications to populate the 7-day decision trend chart."
            />
          ) : (
            <div className="h-60 w-full" aria-label="Bar chart showing daily shortlisted and rejected candidates over the last 7 days">
              {mounted ? (
                <Bar data={chartData} options={chartOptions} />
              ) : (
                <div className="h-full w-full rounded-lg bg-[var(--surface-muted)] animate-pulse" />
              )}
            </div>
          )}
        </ChartContainer>
      </div>

      {/* Recent Candidates + Top Skills */}
      <div className="grid gap-5 xl:grid-cols-12">
        <SurfaceCard className="xl:col-span-8 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--surface-border)]">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Recent Candidates</h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Latest submissions with advisory AI match scores and current pipeline stage
              </p>
            </div>
            <Link
              href="/admin/candidates"
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary-text)] hover:underline shrink-0"
            >
              <span>View all</span>
              <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {recentCandidates.length === 0 ? (
            <EmptyPanel
              icon={Users}
              title="No applications received yet"
              description="Candidate profiles will appear here once applicants apply to an open internship."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] responsive-data-table">
                <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    <th className="px-5 py-3">Candidate</th>
                    <th className="px-3 py-3">Position</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">AI Match</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {recentCandidates.map((a) => {
                    const score = getCandidateScore(a);
                    return (
                      <tr key={a.id} className="hover:bg-[var(--surface-muted)]/40 transition-colors">
                        <td data-label="Candidate" className="px-5 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AvatarInitials name={a.personal?.name || 'Candidate'} size="sm" />
                            <div className="min-w-0">
                              <Link
                                href={`/admin/candidates/${a.id}`}
                                className="font-semibold text-[var(--text-main)] hover:text-[var(--primary-text)] truncate block"
                              >
                                {a.personal?.name || 'Unnamed'}
                              </Link>
                              <span className="text-xs text-[var(--text-muted)] truncate block">
                                {a.personal?.email || 'No email'}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td data-label="Position" className="px-3 py-3 text-[var(--text-muted)]">
                          <span className="font-medium text-[var(--text-main)]">
                            {a.position?.title || 'Unassigned'}
                          </span>
                        </td>
                        <td data-label="Status" className="px-3 py-3">
                          <HrStatusBadge status={a.status} />
                        </td>
                        <td data-label="AI Match" className="px-3 py-3">
                          <AiScoreIndicator score={score} showBar={false} compact={true} />
                        </td>
                        <td data-label="Action" className="px-5 py-3 sm:text-right">
                          <Link
                            href={`/admin/candidates/${a.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--text-main)] transition-colors"
                          >
                            <span>Review</span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="xl:col-span-4 p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Top Candidate Skills</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Ranked by unique candidate count across active applications
            </p>
          </div>
          {topSkills.length === 0 ? (
            <EmptyPanel
              icon={FileText}
              title="No skill data yet"
              description="Skills extracted from applicant CVs will rank here automatically."
            />
          ) : (
            <div className="space-y-3 flex-1">
              {topSkills.map(([skill, count], idx) => (
                <div key={skill} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-main)] truncate">
                      <span className="text-[var(--text-subtle)] mr-1.5 tabular-nums">{idx + 1}.</span>
                      {skill}
                    </span>
                    <span className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-main)] tabular-nums shrink-0">
                      {count} {count === 1 ? 'candidate' : 'candidates'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] dark:bg-[#60A5FA]"
                      style={{ width: `${Math.round((count / maxSkillCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Recent Activity + Quick Actions & Urgent Queue */}
      <div className="grid gap-5 xl:grid-cols-12">
        <SurfaceCard className="xl:col-span-8 p-5">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-[var(--surface-border)]">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Recent Activity</h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Chronological status transitions recorded by HR reviewers
              </p>
            </div>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">Audit trail</span>
          </div>

          {activityFeed.length === 0 ? (
            <EmptyPanel
              icon={Activity}
              title="No status transitions yet"
              description="Stage updates (Shortlist, Interview, Hire, Reject) will appear here chronologically."
            />
          ) : (
            <ol className="divide-y divide-[var(--surface-border)]">
              {activityFeed.map((e) => (
                <li key={e.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--primary-text)]">
                    <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-[var(--text-main)] leading-snug">
                      <Link
                        href={`/admin/candidates/${e.applicationId}`}
                        className="font-semibold hover:text-[var(--primary-text)] hover:underline"
                      >
                        {e.candidateName}
                      </Link>
                      {': '}
                      <span className="font-medium text-[var(--text-muted)]">{getHrStatusLabel(e.from)}</span>
                      <MoveRight className="inline w-3.5 h-3.5 mx-1.5 text-[var(--text-subtle)]" aria-hidden="true" />
                      <span className="font-semibold text-[var(--text-main)]">{getHrStatusLabel(e.to)}</span>
                    </p>
                    {(e.reason || e.note) && (
                      <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                        {e.reason || e.note}
                      </p>
                    )}
                  </div>
                  <time
                    suppressHydrationWarning
                    className="shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums"
                  >
                    {formatDateTime(e.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </SurfaceCard>

        <div className="xl:col-span-4 space-y-5">
          {/* Quick Actions */}
          <SurfaceCard className="p-5">
            <h2 className="text-[16px] font-semibold text-[var(--text-main)] mb-3">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-2">
              {[
                { href: '/admin/positions', label: 'Post New Position', desc: 'Create & publish an open role', icon: BriefcaseBusiness, color: 'text-[var(--primary-text)] bg-[var(--primary-subtle)]' },
                { href: '/admin/interviews', label: 'Schedule Interview', desc: 'Send invite & meeting link', icon: CalendarPlus, color: 'text-[#6D28D9] dark:text-[#C4B5FD] bg-[var(--brand-accent-subtle)]' },
                { href: '/admin/reports', label: 'Export Analytics Report', desc: 'Download filtered CSV dataset', icon: FileBarChart, color: 'text-[var(--success-fg)] bg-[var(--success-subtle)]' },
                { href: '/admin/upload-cvs', label: 'Bulk Candidate Intake', desc: 'Import candidates via CSV', icon: Users, color: 'text-[var(--warning-fg)] bg-[var(--warning-subtle)]' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-center gap-3 rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)]/60 hover:bg-[var(--surface-muted)] hover:border-[var(--primary)]/40 p-2.5 transition-colors"
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.color}`}>
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--text-main)]">{item.label}</p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{item.desc}</p>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-subtle)] group-hover:text-[var(--primary-text)] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </SurfaceCard>

          {/* Urgent Action Queue */}
          <SurfaceCard className="p-5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Urgent Action Queue</h2>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  urgentQueue.length > 0
                    ? 'border-[var(--danger-border)] bg-[var(--danger-subtle)] text-[var(--danger-fg)]'
                    : 'border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)]'
                }`}
              >
                {urgentQueue.length > 0 ? `${urgentQueue.length} overdue` : 'All clear'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mb-3.5">
              Applications pending initial HR review for more than 48 hours
            </p>

            {urgentQueue.length === 0 ? (
              <div className="rounded-lg border border-[var(--success-border)] bg-[var(--success-subtle)] p-3 flex items-center gap-2.5 text-xs font-medium text-[var(--success-fg)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>No applications are currently overdue for review.</span>
              </div>
            ) : (
              <div className="space-y-2">
                {urgentQueue.slice(0, 5).map((a) => (
                  <Link
                    key={a.id}
                    href={`/admin/candidates/${a.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)]/60 hover:bg-[var(--surface-muted)] px-3 py-2 text-xs transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-[var(--danger)] shrink-0" />
                      <span className="truncate font-semibold text-[var(--text-main)]">
                        {a.personal?.name || a.trackingId}
                      </span>
                    </span>
                    <span className="shrink-0 rounded bg-[var(--danger-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--danger-fg)] tabular-nums">
                      {a.hoursPending}h
                    </span>
                  </Link>
                ))}
              </div>
            )}

            <Link
              href="/admin/candidates?status=in_review"
              className="group mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary-text)] hover:underline"
            >
              <span>Open review queue</span>
              <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
