import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MapPin,
  Clock,
  Briefcase,
  Calendar,
  CheckCircle2,
  CircleArrowRight,
  CircleArrowLeft,
  Sparkles,
  Share2
} from 'lucide-react';
import PublicNav from '@/components/layout/PublicNav';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import SkillChip from '@/components/ui/SkillChip';
import { getCurrentUser } from '@/lib/auth/guards';
import { positionsRepository } from '@/lib/repositories';

export const dynamic = 'force-dynamic';

export default async function PositionDetailPage({ params }) { params = await params;
  const { id } = params;
  const user = await getCurrentUser();
  const position = await positionsRepository.getById(id);

  if (!position || !['open', 'active', 'closed'].includes(String(position.status || '').toLowerCase())) {
    notFound();
  }

  const isClosed = position.status === 'closed';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)] transition-colors">
      <PublicNav user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Back Link */}
        <Link
          href="/positions"
          className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
        >
          <CircleArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
          <span>Back to all internships</span>
        </Link>

        {/* Hero Card */}
        <div className="p-6 sm:p-8 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--primary)] uppercase tracking-wider">
                {position.department}
              </span>
              <Badge variant={position.workMode === 'Remote' ? 'teal' : position.workMode === 'Hybrid' ? 'purple' : 'default'} size="sm">
                {position.workMode}
              </Badge>
              {isClosed && <Badge variant="danger" size="sm">Applications Closed</Badge>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-[var(--text-main)]">
              {position.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[var(--text-subtle)]" />
                <span>{position.location}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[var(--text-subtle)]" />
                <span>{position.duration}</span>
              </div>
              {position.timing && (
                <div className="flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>{position.timing}</span>
                </div>
              )}
              {position.stipend && (
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>{position.stipend}</span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[var(--text-subtle)]" />
                <span>Deadline: {position.deadline}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isClosed ? (
              <Button variant="outline" size="lg" disabled>
                Closed
              </Button>
            ) : (
              <Link href={`/apply/${position.id}`} prefetch={false}>
                <Button variant="primary" size="lg" className="shadow-md shadow-blue-500/20 px-8">
                  <span>Apply Now</span>
                  <CircleArrowRight className="w-4 h-4 shrink-0" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Two Column Details Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Info */}
          <div className="lg:col-span-8 space-y-6">
            {/* Description */}
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-3">
              <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
                About the Internship
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                {position.description}
              </p>
            </div>

            {/* Responsibilities */}
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-3">
              <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
                Key Responsibilities
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                {position.responsibilities || 'Participate in team agile sprints, contribute to production feature implementations, build test suites, and present deliverables.'}
              </p>
            </div>

            {/* Eligibility */}
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-3">
              <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
                Eligibility &amp; Prerequisites
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                {position.eligibility || 'Enrolled in an accredited Bachelor degree program in Computer Science, Software Engineering, or related discipline with good academic standing.'}
              </p>
            </div>

            {/* Skills */}
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
              <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
                Skills &amp; Competencies
              </h2>

              <div>
                <span className="text-xs font-semibold text-[var(--text-main)] block mb-2">
                  Required Skills:
                </span>
                <div className="flex flex-wrap gap-2">
                  {position.requiredSkills?.map((s) => (
                    <SkillChip key={s} name={s} variant="primary" />
                  ))}
                </div>
              </div>

              {position.preferredSkills && position.preferredSkills.length > 0 && (
                <div className="pt-2">
                  <span className="text-xs font-semibold text-[var(--text-main)] block mb-2">
                    Preferred (Bonus) Skills:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {position.preferredSkills.map((s) => (
                      <SkillChip key={s} name={s} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Summary Sidebar */}
          <div className="lg:col-span-4 space-y-4 sticky top-24">
            <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
              <h3 className="text-sm font-bold font-heading text-[var(--text-main)]">
                Internship Overview
              </h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                  <span className="text-[var(--text-muted)]">Openings</span>
                  <span className="font-semibold text-[var(--text-main)]">{position.openings || 1} Positions</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                  <span className="text-[var(--text-muted)]">Work Mode</span>
                  <span className="font-semibold text-[var(--text-main)]">{position.workMode}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                  <span className="text-[var(--text-muted)]">Duration</span>
                  <span className="font-semibold text-[var(--text-main)]">{position.duration}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[var(--surface-border)]">
                  <span className="text-[var(--text-muted)]">Stipend</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{position.stipend || 'Competitive'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-[var(--text-muted)]">Application Closes</span>
                  <span className="font-semibold text-[var(--text-main)]">{position.deadline}</span>
                </div>
              </div>

              <div className="pt-2">
                {isClosed ? (
                  <Button variant="outline" className="w-full" disabled>
                    Applications Closed
                  </Button>
                ) : (
                  <Link href={`/apply/${position.id}`} prefetch={false}>
                    <Button variant="primary" className="w-full">
                      <span>Apply for this Position</span>
                      <CircleArrowRight className="w-4 h-4 shrink-0" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            {/* Application Tip Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/70 to-indigo-50/50 dark:from-slate-900/80 dark:to-slate-800/80 border border-blue-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--primary)]">
                <Sparkles className="w-4 h-4" />
                <span>Application Tip</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                Ensure your CV clearly highlights coursework and projects relevant to the required skills (<span className="font-semibold text-[var(--text-main)]">{position.requiredSkills?.slice(0, 3).join(', ')}</span>) so our hiring team can review your profile thoroughly.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
