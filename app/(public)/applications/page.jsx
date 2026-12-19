import Link from 'next/link';
import { redirect } from 'next/navigation';
import ApplicantShell from '@/components/layout/ApplicantShell';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, interviewsRepository, positionsRepository } from '@/lib/repositories';
import { formatPktDate } from '@/lib/utils/timezone';
import Badge from '@/components/ui/Badge';
import {
  Briefcase,
  ArrowRight,
  Clock,
  CheckCircle2,
  FileText,
  Sparkles,
  Search,
  ExternalLink,
  ChevronRight,
  Calendar,
  MapPin,
  Video
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ApplicationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?expired=1&redirect=%2Fapplications');

  const [apps, positions, allInterviews] = await Promise.all([
    applicationsRepository.getByUserId(user.id),
    positionsRepository.getAll(),
    interviewsRepository.getAll(),
  ]);
  const list = apps.sort(
    (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
  );

  const totalCount = list.length;
  const draftCount = list.filter((a) => a.status === 'draft').length;
  const inReviewCount = list.filter((a) => ['submitted', 'ai_screening', 'in_review'].includes(a.status)).length;
  const shortlistedCount = list.filter((a) => ['shortlisted', 'interview', 'selected'].includes(a.status)).length;

  return (
    <ApplicantShell user={user}>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider">
              Candidate Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[var(--text-main)] mt-1">
              My Applications
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
              Manage your active drafts and monitor your real-time recruitment progress.
            </p>
          </div>

          <Link
            href="/positions"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-md shadow-blue-500/20 hover:opacity-95 transition-all w-fit"
          >
            <Search className="w-4 h-4" />
            <span>Explore Internships</span>
          </Link>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft">
            <span className="text-xs text-[var(--text-muted)] font-medium">Total Applied</span>
            <div className="text-2xl font-bold font-heading text-[var(--text-main)] mt-1">
              {totalCount}
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft">
            <span className="text-xs text-blue-600 dark:text-blue-400 font-medium">In Review</span>
            <div className="text-2xl font-bold font-heading text-[var(--text-main)] mt-1">
              {inReviewCount}
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft">
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">Shortlisted</span>
            <div className="text-2xl font-bold font-heading text-[var(--text-main)] mt-1">
              {shortlistedCount}
            </div>
          </div>
          <div className="p-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft">
            <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">Drafts</span>
            <div className="text-2xl font-bold font-heading text-[var(--text-main)] mt-1">
              {draftCount}
            </div>
          </div>
        </div>

        {/* Applications List */}
        {list.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft space-y-4">
            <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[var(--primary)] flex items-center justify-center mx-auto">
              <Briefcase className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-heading text-[var(--text-main)]">
                No Applications Yet
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm mx-auto">
                You haven&apos;t submitted any internship applications yet. Browse open positions to find opportunities that match your skills.
              </p>
            </div>
            <Link
              href="/positions"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-md shadow-blue-500/20 hover:opacity-95 transition-opacity"
            >
              <span>Browse Open Positions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {list.map((a) => {
              const p = positions.find((x) => String(x.id) === String(a.positionId));
              const isDraft = a.status === 'draft';
              const scheduledInterviews = allInterviews
                .filter((iv) => String(iv.applicationId) === String(a.id) && iv.status !== 'cancelled')
                .sort((x, y) => new Date(y.createdAt || 0) - new Date(x.createdAt || 0));
              const interview = scheduledInterviews[0] || null;
              const safeMeetingUrl = interview?.meetingLink && /^https?:\/\//i.test(interview.meetingLink.trim())
                ? interview.meetingLink.trim()
                : null;
              const dateStr = formatPktDate(a.updatedAt || a.submittedAt || a.createdAt, 'Recently');

              return (
                <div
                  key={a.id}
                  className="p-5 sm:p-6 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-soft hover:border-[var(--primary)]/40 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-5"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider">
                        {p?.department || 'Internship'}
                      </span>
                      <Badge
                        variant={
                          isDraft
                            ? 'warning'
                            : a.status === 'shortlisted'
                            ? 'success'
                            : a.status === 'interview'
                            ? 'purple'
                            : a.status === 'rejected'
                            ? 'danger'
                            : 'default'
                        }
                        size="sm"
                      >
                        {a.status === 'ai_screening' ? 'Under Review' : String(a.status || 'submitted').replaceAll('_', ' ')}
                      </Badge>
                    </div>

                    <h3 className="text-lg font-bold font-heading text-[var(--text-main)]">
                      {p?.title || 'Internship Application'}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                      <div className="flex items-center gap-1.5 font-mono">
                        <FileText className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        <span>{a.trackingId}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        <span>{isDraft ? `Draft saved: ${dateStr}` : `Submitted: ${dateStr}`}</span>
                      </div>
                      {p?.workMode && (
                        <div className="text-[var(--text-subtle)]">· {p.workMode}</div>
                      )}
                    </div>

                    {interview && (
                      <div className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 text-xs space-y-1.5">
                        <div className="flex flex-wrap items-center gap-3 font-semibold text-[var(--text-main)]">
                          <span className="inline-flex items-center gap-1.5 text-[var(--primary)]">
                            <Calendar className="w-3.5 h-3.5" />
                            Interview Scheduled: {interview.date} at {interview.time}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] px-2.5 py-0.5 text-[11px]">
                            <Video className="w-3 h-3 text-[var(--primary)]" />
                            {interview.mode}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[var(--text-muted)]">
                          {interview.mode === 'On-site' ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                              Location: <strong className="text-[var(--text-main)]">{interview.location || 'TBA'}</strong>
                            </span>
                          ) : safeMeetingUrl ? (
                            <a
                              href={safeMeetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline break-all"
                            >
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                              Join Interview Link: {safeMeetingUrl}
                            </a>
                          ) : interview.meetingLink ? (
                            <span>Meeting Link: <strong className="text-[var(--text-main)]">{interview.meetingLink}</strong></span>
                          ) : null}
                        </div>
                        {interview.deadline && (
                          <p className="text-amber-700 dark:text-amber-300 font-semibold">
                            Response Deadline: {interview.deadline}
                          </p>
                        )}
                        {interview.notes && (
                          <p className="text-[var(--text-muted)]">
                            Message from HR: <span className="text-[var(--text-main)]">{interview.notes}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {isDraft ? (
                      <Link
                        href={`/apply/${a.positionId}`}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-md shadow-blue-500/20 hover:opacity-95 transition-opacity"
                      >
                        <span>Continue Application</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <Link
                        href={`/applications/${encodeURIComponent(a.trackingId)}`}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)]/50 hover:bg-[var(--surface-muted)] text-[var(--text-main)] text-xs font-semibold transition-colors"
                      >
                        <span>View Progress</span>
                        <ChevronRight className="w-4 h-4 text-[var(--text-subtle)]" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ApplicantShell>
  );
}
