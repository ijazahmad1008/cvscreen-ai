import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ApplicantShell from '@/components/layout/ApplicantShell';
import ProgressRing from '@/components/ui/ProgressRing';
import Timeline from '@/components/ui/Timeline';
import Badge from '@/components/ui/Badge';
import SkillChip from '@/components/ui/SkillChip';
import { getCurrentUser } from '@/lib/auth/guards';
import { formatPktDate } from '@/lib/utils/timezone';
import {
  applicationsRepository,
  interviewsRepository,
  positionsRepository
} from '@/lib/repositories';
import {
  CheckCircle2,
  Clock,
  CircleArrowLeft,
  FileText,
  Download,
  Briefcase,
  MapPin,
  Calendar,
  Sparkles,
  Lightbulb,
  ShieldCheck,
  Video,
  ExternalLink
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function ApplicationProgressPage({ params }) { params = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?expired=1&redirect=${encodeURIComponent(`/applications/${params.trackingId}`)}`);
  }

  const trackingId = decodeURIComponent(params.trackingId);
  const app = await applicationsRepository.getByTrackingId(trackingId);
  if (!app || String(app.userId) !== String(user.id)) {
    notFound();
  }

  const [position, appInterviews] = await Promise.all([
    positionsRepository.getById(app.positionId),
    interviewsRepository.getByApplicationId(app.id),
  ]);
  const scheduledInterviews = (appInterviews || [])
    .filter((iv) => iv.status !== 'cancelled')
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const latestInterview = scheduledInterviews[0] || null;
  const safeMeetingUrl = latestInterview?.meetingLink && /^https?:\/\//i.test(latestInterview.meetingLink.trim())
    ? latestInterview.meetingLink.trim()
    : null;

  // Compute Indicative Skill Match (Public: only skill overlap, never internal HR score)
  const candidateSkills = (app.skills || []).map((s) => String(s).toLowerCase().trim());
  const reqSkills = (position?.requiredSkills || []).map((s) => String(s).toLowerCase().trim());
  const prefSkills = (position?.preferredSkills || []).map((s) => String(s).toLowerCase().trim());

  let indicativeScore = 75;
  if (reqSkills.length > 0) {
    const matchedReq = reqSkills.filter((s) => candidateSkills.includes(s)).length;
    const reqRatio = matchedReq / reqSkills.length;
    let prefRatio = 1;
    if (prefSkills.length > 0) {
      const matchedPref = prefSkills.filter((s) => candidateSkills.includes(s)).length;
      prefRatio = matchedPref / prefSkills.length;
    }
    indicativeScore = Math.min(100, Math.max(20, Math.round(reqRatio * 80 + prefRatio * 20)));
  }

  const isRejected = app.status === 'rejected';
  const isSelected = app.status === 'selected';
  const interviewScheduled = Boolean(latestInterview) || app.status === 'interview' || isSelected;
  const decided = isRejected || isSelected;

  // Simple applicant-facing progress: submitted -> waiting for response -> interview (then the outcome).
  const timelineItems = [
    {
      id: 'step_1',
      title: 'Application Submitted',
      description: 'Your application and CV were securely received by SectionSoft.',
      status: 'completed',
      date: app.submittedAt ? formatPktDate(app.submittedAt, 'Completed') : 'Completed'
    },
    {
      id: 'step_2',
      title: 'Waiting for Response',
      description: decided
        ? 'Our recruitment team finished reviewing your application.'
        : 'Our team is reviewing your qualifications, skills, and CV. If you are shortlisted, an interview invitation will be sent by email and appear in this portal.',
      status: decided || interviewScheduled ? 'completed' : 'upcoming',
      date: decided || interviewScheduled ? 'Reviewed' : 'In progress'
    }
  ];

  if (!isRejected || latestInterview) {
    timelineItems.push({
      id: 'step_3',
      title: 'Interview Scheduled',
      description: latestInterview
        ? `${latestInterview.date} at ${latestInterview.time} (${latestInterview.mode})${latestInterview.mode === 'On-site' ? ` · Location: ${latestInterview.location}` : latestInterview.meetingLink ? ` · Link: ${latestInterview.meetingLink}` : ''}`
        : 'No interview scheduled yet. You will be notified when one is arranged.',
      status: latestInterview ? 'completed' : app.status === 'interview' ? 'upcoming' : 'pending',
      date: latestInterview ? `${latestInterview.date} · ${latestInterview.time}` : 'Pending'
    });
  }

  if (isRejected) {
    timelineItems.push({
      id: 'step_final',
      title: 'Decision Reached',
      description: 'Thank you for your interest. We encourage you to apply for future internship cycles.',
      status: 'rejected',
      date: 'Decided'
    });
  } else if (isSelected) {
    timelineItems.push({
      id: 'step_final',
      title: 'Selected',
      description: 'Congratulations! You have been selected for this internship position.',
      status: 'completed',
      date: 'Decided'
    });
  }

  return (
    <ApplicantShell user={user}>
      <div className="space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/applications"
            className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
          >
            <CircleArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
            <span>Back to My Applications</span>
          </Link>

          <span className="text-xs font-mono font-medium px-3 py-1 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)] border border-[var(--surface-border)]">
            Tracking ID: {app.trackingId}
          </span>
        </div>

        {/* Success / Status Banner (Mockup 2) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center text-white shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold font-heading">
                {isRejected
                  ? 'Application Review Complete'
                  : app.status === 'selected'
                  ? 'Application Successful!'
                  : 'Application Received & Under Review'}
              </h2>
              <p className="text-xs text-white/80 mt-0.5">
                Applied on {app.submittedAt ? formatPktDate(app.submittedAt, 'Recent') : 'Recent'} · Position: {position?.title || 'Internship'}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <span className="px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm border border-white/30">
              {app.status === 'ai_screening' ? 'Under Review' : String(app.status || 'submitted').replaceAll('_', ' ')}
            </span>
          </div>
        </div>

        {/* Two-Column Grid: Left Progress & Job Details, Right Scores & Sidebar Cards */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Column (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Position Overview Card */}
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider">
                    {position?.department || 'Engineering'}
                  </span>
                  <h3 className="text-xl font-bold font-heading text-[var(--text-main)] mt-1">
                    {position?.title || 'Internship Position'}
                  </h3>
                </div>
                <Badge variant={position?.workMode === 'Remote' ? 'teal' : 'default'} size="sm">
                  {position?.workMode || 'On-site'}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)] pt-1">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>{position?.location || 'Pakistan'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>{position?.duration || '3 Months'}</span>
                </div>
                {position?.stipend && (
                  <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {position.stipend}
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>Deadline: {position?.deadline || 'Open'}</span>
                </div>
              </div>
            </div>

            {/* Scheduled Interview Details Card */}
            {latestInterview && (
              <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--surface-border)] pb-3">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-[var(--primary)]" />
                    <h3 className="text-sm font-bold font-heading text-[var(--text-main)]">
                      Your Scheduled Interview
                    </h3>
                  </div>
                  <Badge variant="purple" size="sm">{latestInterview.mode}</Badge>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3">
                    <span className="text-[var(--text-muted)] block">Date</span>
                    <span className="font-bold text-sm text-[var(--text-main)] mt-0.5 block">{latestInterview.date}</span>
                  </div>
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3">
                    <span className="text-[var(--text-muted)] block">Time</span>
                    <span className="font-bold text-sm text-[var(--text-main)] mt-0.5 block">{latestInterview.time}</span>
                  </div>
                </div>

                {latestInterview.mode === 'On-site' ? (
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 text-xs flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    <span>Location: <strong className="text-[var(--text-main)]">{latestInterview.location || 'TBA'}</strong></span>
                  </div>
                ) : safeMeetingUrl ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 text-xs">
                    <div className="min-w-0">
                      <span className="text-[var(--text-muted)] block">Meeting Link</span>
                      <a
                        href={safeMeetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[var(--primary)] hover:underline break-all"
                      >
                        {safeMeetingUrl}
                      </a>
                    </div>
                    <a
                      href={safeMeetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Join Interview
                    </a>
                  </div>
                ) : latestInterview.meetingLink ? (
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 text-xs">
                    Meeting Link: <strong className="text-[var(--text-main)]">{latestInterview.meetingLink}</strong>
                  </div>
                ) : null}

                {latestInterview.deadline && (
                  <div className="rounded-xl border border-amber-300/60 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs font-semibold text-amber-900 dark:text-amber-200">
                    Response / Confirmation Deadline: {latestInterview.deadline}
                  </div>
                )}

                {latestInterview.notes && (
                  <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-3.5 text-xs text-[var(--text-muted)]">
                    <strong className="text-[var(--text-main)]">Message from HR:</strong> {latestInterview.notes}
                  </div>
                )}
              </div>
            )}

            {/* Vertical Timeline (Matching Image 2) */}
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--surface-border)] pb-4">
                <div>
                  <h3 className="text-sm font-bold font-heading text-[var(--text-main)]">
                    Application Status Timeline
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Live updates as your application progresses through our hiring stages
                  </p>
                </div>
                <Clock className="w-4 h-4 text-[var(--text-subtle)]" />
              </div>

              <Timeline items={timelineItems} />

              <div className="p-3.5 rounded-xl bg-[var(--surface-muted)]/50 border border-[var(--surface-border)] text-xs text-[var(--text-muted)] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
                <span>
                  SectionSoft HR and department leads review every application carefully. Internal evaluation notes remain confidential.
                </span>
              </div>
            </div>

            {/* Skills Match Overview */}
            {position?.requiredSkills?.length > 0 && (
              <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold font-heading text-[var(--text-main)] uppercase tracking-wider">
                    Required Skills Alignment
                  </h4>
                  <span className="text-xs text-[var(--text-muted)]">
                    {candidateSkills.filter((s) => reqSkills.includes(s)).length} of {reqSkills.length} matched
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {position.requiredSkills.map((req) => {
                    const matched = candidateSkills.includes(req.toLowerCase());
                    return (
                      <span
                        key={req}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                          matched
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <span>{matched ? '✓' : '○'}</span>
                        <span>{req}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar Column */}
          <div className="space-y-6">
            {/* Resume / CV Card */}
            <div className="p-5 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">
                <FileText className="w-4 h-4 text-[var(--primary)]" />
                <span>Submitted Resume</span>
              </div>

              <div className="p-3 rounded-xl bg-[var(--surface-muted)]/60 border border-[var(--surface-border)] text-xs">
                <div className="font-semibold text-[var(--text-main)] truncate">
                  {app.cvName || 'Resume.pdf'}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Securely stored on server
                </div>
              </div>

              {app.cvId && (
                <a
                  href={`/api/applications/cv/${encodeURIComponent(app.cvId)}`}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download My CV</span>
                </a>
              )}
            </div>

            {/* Interview Preparation Tip */}
            <div className="p-5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                <Lightbulb className="w-4 h-4" />
                <span>Interview Preparation</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Keep an eye on your email for interview invitations. Prepare concise walkthroughs of your top 2 projects
                using the STAR method (Situation, Task, Action, Result).
              </p>
            </div>
          </div>
        </div>
      </div>
    </ApplicantShell>
  );
}
