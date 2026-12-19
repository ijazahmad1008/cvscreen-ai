'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  BookmarkCheck,
  CalendarDays,
  CheckCheck,
  UserX,
  Briefcase,
  BarChart3,
  Info,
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
import { getPktDateKey } from '@/lib/utils/timezone';
import {
  PageHeader,
  KpiCard,
  SurfaceCard,
  ChartContainer,
  HrStatusBadge,
  AiScoreIndicator,
  ToastBanner,
  EmptyPanel,
  HR_INPUT_CLASS,
  HR_BTN_PRIMARY,
} from '@/components/admin/AdminUI';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function ReportsClient({ summary, byStatus = [], byPosition = [] }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const sync = () => setIsDark(document.documentElement.getAttribute('data-theme') === 'dark');
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  async function downloadCsv() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const q = new URLSearchParams();
      if (from) q.set('from', from);
      if (to) q.set('to', to);
      const r = await fetch(`/api/admin/reports?${q.toString()}`);
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Could not generate CSV report.');
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sectionsoft-hr-report-${getPktDateKey(new Date())}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setNotice('HR recruitment CSV report exported successfully.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const maxStatus = Math.max(0, ...byStatus.map((s) => s.count));
  const statusChartData = useMemo(
    () => ({
      labels: byStatus.map((s) => s.label),
      datasets: [
        {
          label: 'Candidates',
          data: byStatus.map((s) => s.count),
          backgroundColor: [
            isDark ? '#38BDF8' : '#0284C7',
            isDark ? '#F59E0B' : '#D97706',
            isDark ? '#10B981' : '#059669',
            isDark ? '#60A5FA' : '#2563EB',
            isDark ? '#8B5CF6' : '#6D28D9',
            isDark ? '#F87171' : '#DC2626',
          ],
          borderRadius: 6,
          maxBarThickness: 36,
        },
      ],
    }),
    [byStatus, isDark]
  );

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? '#1E293B' : '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: isDark ? '#94A3B8' : '#64748B', font: { size: 11 } },
          border: { color: isDark ? '#334155' : '#E2E8F0' },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(4, maxStatus + 1),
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
    [isDark, maxStatus]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Analytics', href: '/admin/dashboard' }, { label: 'Reports' }]}
        title="Reports & Analytics"
        description="Analyze live recruitment metrics across positions and export filtered candidate datasets to CSV."
      />

      {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {notice && <ToastBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <KpiCard label="Total Applications" value={summary.total} icon={FileText} tone="primary" />
        <KpiCard label="Progressing" value={summary.shortlisted} icon={BookmarkCheck} tone="success" />
        <KpiCard label="Interviews" value={summary.interviews} icon={CalendarDays} tone="info" />
        <KpiCard label="Hired" value={summary.hired} icon={CheckCheck} tone="purple" />
        <KpiCard label="Rejected" value={summary.rejected} icon={UserX} tone="danger" />
        <KpiCard label="Open Positions" value={summary.positions} icon={Briefcase} tone="neutral" />
      </div>

      {/* Charts + CSV Export Grid */}
      <div className="grid gap-5 xl:grid-cols-12">
        <ChartContainer
          title="Applications by Pipeline Stage"
          subtitle="Live distribution across all submitted applications"
          className="xl:col-span-7"
        >
          {summary.total === 0 ? (
            <EmptyPanel
              icon={BarChart3}
              title="No application data to chart"
              description="Submitted applications will automatically visualize across hiring stages here."
            />
          ) : (
            <div className="h-64 w-full" aria-label="Bar chart of applications grouped by recruitment stage">
              {mounted ? (
                <Bar data={statusChartData} options={chartOptions} />
              ) : (
                <div className="h-full w-full rounded-lg bg-[var(--surface-muted)] animate-pulse" />
              )}
            </div>
          )}
        </ChartContainer>

        {/* Filtered CSV Export Card */}
        <SurfaceCard className="xl:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-lg border border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Export Candidate Dataset</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Includes candidate contact, position, stage, advisory AI score, skills, and interview counts.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                <span>From Date (optional)</span>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className={HR_INPUT_CLASS}
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                <span>To Date (optional)</span>
                <input
                  type="date"
                  value={to}
                  min={from || undefined}
                  onChange={(e) => setTo(e.target.value)}
                  className={HR_INPUT_CLASS}
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={downloadCsv}
            className={`${HR_BTN_PRIMARY} w-full h-10`}
          >
            <Download className="w-4 h-4" />
            <span>{busy ? 'Generating CSV...' : 'Export Filtered CSV Report'}</span>
          </button>
        </SurfaceCard>
      </div>

      {/* Position Performance Table */}
      <SurfaceCard className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--surface-border)]">
          <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Performance by Position</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Real applicant volume, conversion counts, and average advisory AI match score per role
          </p>
        </div>

        {byPosition.length === 0 ? (
          <EmptyPanel
            icon={Briefcase}
            title="No positions recorded"
            description="Create internship positions to track per-role funnel performance."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] responsive-data-table">
              <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Position</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Applicants</th>
                  <th className="px-4 py-3">Progressing</th>
                  <th className="px-4 py-3">Hired</th>
                  <th className="px-5 py-3">Avg AI Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {byPosition.map((pos) => (
                  <tr key={pos.id} className="hover:bg-[var(--surface-muted)]/40 transition-colors">
                    <td data-label="Position" className="px-5 py-3.5 font-semibold text-[var(--text-main)]">
                      {pos.title}
                    </td>
                    <td data-label="Department" className="px-4 py-3.5 text-[var(--text-muted)]">
                      {pos.department}
                    </td>
                    <td data-label="Status" className="px-4 py-3.5">
                      <HrStatusBadge status={pos.status} kind="position" />
                    </td>
                    <td data-label="Applicants" className="px-4 py-3.5 font-semibold text-[var(--text-main)] tabular-nums">
                      {pos.applicants}
                    </td>
                    <td data-label="Progressing" className="px-4 py-3.5 font-medium text-[var(--success-fg)] tabular-nums">
                      {pos.shortlisted}
                    </td>
                    <td data-label="Hired" className="px-4 py-3.5 font-semibold text-[var(--primary-text)] tabular-nums">
                      {pos.hired}
                    </td>
                    <td data-label="Avg AI Match" className="px-5 py-3.5">
                      <AiScoreIndicator score={pos.avgScore} showBar={false} compact={true} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Info className="w-3.5 h-3.5 shrink-0 text-[var(--info)]" />
        <span>
          All displayed metrics and CSV exports originate directly from stored Firestore application records. AI screening is advisory only.
        </span>
      </p>
    </div>
  );
}
