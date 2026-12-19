import Link from 'next/link';
import {
  CircleArrowRight,
  Building2,
  Mail,
  Phone,
  MapPin,
  Globe,
  Users,
  ExternalLink,
  BookOpen,
  Award,
} from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import LinkedInIcon from '@/components/ui/LinkedInIcon';
import { getCurrentUser } from '@/lib/auth/guards';
import COMPANY_PROFILE from '@/lib/data/companyProfile';
import {
  PageHeader,
  SurfaceCard,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';

export default async function HRHelpPage() {
  const user = await getCurrentUser();
  const c = COMPANY_PROFILE;

  const workflows = [
    {
      step: '01',
      title: 'Create & Publish a Position',
      body: 'Open Positions, click Create Position, complete the role details, stipend, working hours, deadline, and required skills, then publish.',
      href: '/admin/positions',
      action: 'Open Positions',
    },
    {
      step: '02',
      title: 'Configure Evaluation Criteria',
      body: 'Open Evaluation Criteria, select a position, configure the five scoring weights to total 100%, and save to immediately re-score candidates.',
      href: '/admin/criteria',
      action: 'Open Criteria',
    },
    {
      step: '03',
      title: 'Review AI Screening Results',
      body: 'Inspect candidate match scores, breakdown metrics, highlighted CV text evidence, and manual review flags from Screening Results or Candidate Dossier.',
      href: '/admin/screening',
      action: 'Open Screening',
    },
    {
      step: '04',
      title: 'Manage Shortlisted Candidates',
      body: 'Filter and progress candidates across Shortlisted, Interview, and Hired stages with full audit logging.',
      href: '/admin/shortlisted',
      action: 'Open Shortlisted',
    },
    {
      step: '05',
      title: 'Schedule Interviews & Dispatch Invites',
      body: 'Book interview dates, add Google Meet/Zoom links or office locations, set confirmation deadlines, and trigger immediate portal + email invites.',
      href: '/admin/interviews',
      action: 'Open Interviews',
    },
    {
      step: '06',
      title: 'Bulk Import & Analytics Export',
      body: 'Batch import CSV records via Bulk Intake or export date-filtered recruitment reports in CSV format from Reports.',
      href: '/admin/reports',
      action: 'Open Reports',
    },
  ];

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Administration', href: '/admin/dashboard' }, { label: 'Help & Directory' }]}
          title="Help, Company Profile & Directory"
          description={`Official ${c.legalName} leadership directory, technical department leads, campus contacts, and HR workflow documentation.`}
          actions={
            <Link href="/about" className={HR_BTN_SECONDARY}>
              <Globe className="w-4 h-4" />
              <span>Public Company Profile</span>
            </Link>
          }
        />

        {/* Corporate Identity Banner */}
        <SurfaceCard className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--surface-border)] pb-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#44267A] ring-1 ring-purple-500/40 shrink-0 shadow-sm">
                <img src={c.logoPath} alt="SectionSoft Logo" className="w-full h-full object-cover block" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[var(--text-main)]">{c.legalName}</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Established {c.established} · {c.businessType}
                </p>
                <div className="flex flex-wrap gap-4 pt-1 text-xs">
                  <a
                    href={c.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary-text)] hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>sectionsoft.com</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={c.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary-text)] hover:underline"
                  >
                    <LinkedInIcon className="w-3.5 h-3.5" />
                    <span>Company LinkedIn</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {c.milestones.slice(0, 3).map((m) => (
                <div
                  key={m.label}
                  className="rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] px-3.5 py-2 text-center min-w-[96px]"
                >
                  <div className="text-base font-bold text-[var(--text-main)] tabular-nums">{m.value}</div>
                  <div className="text-[10px] font-medium text-[var(--text-muted)]">{m.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Executive Leadership */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#6D28D9] dark:text-[#C4B5FD]" />
              <span>Executive Leadership</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {c.leadership.map((exec) => (
                <div
                  key={exec.name}
                  className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md border border-[var(--brand-accent-border)] bg-[var(--brand-accent-subtle)] px-2 py-0.5 text-[10px] font-bold uppercase text-[#6D28D9] dark:text-[#C4B5FD]">
                        {exec.role}
                      </span>
                      {exec.linkedin && (
                        <a
                          href={exec.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary-text)] hover:underline"
                        >
                          <LinkedInIcon className="w-3.5 h-3.5" />
                          <span>LinkedIn</span>
                        </a>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[var(--text-main)]">{exec.name}</h4>
                      <p className="text-[11px] text-[var(--text-subtle)]">{exec.title}</p>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">{exec.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Department Technical Leads */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[var(--primary-text)]" />
              <span>Technical Delivery Teams &amp; Leads</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {c.technicalTeams.map((team) => (
                <div
                  key={team.department}
                  className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[var(--text-main)]">{team.department}</h4>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {team.members.length} listed
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{team.stack}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {team.members.map((member) => (
                      <span
                        key={member}
                        className="rounded-md border border-[var(--surface-border)] bg-[var(--surface-card)] px-2 py-0.5 text-xs font-medium text-[var(--text-main)]"
                      >
                        {member}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Campuses & Official Contact */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[var(--surface-border)]">
            <div className="space-y-2.5 text-xs">
              <h4 className="font-semibold text-sm text-[var(--text-main)] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[var(--warning)]" />
                <span>Campus &amp; Office Addresses</span>
              </h4>
              {c.offices.map((o) => (
                <div key={o.region} className="rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] p-3 text-[var(--text-muted)] leading-relaxed">
                  <strong className="text-[var(--text-main)] block mb-0.5">{o.region}</strong>
                  {o.address}
                </div>
              ))}
            </div>

            <div className="space-y-2.5 text-xs">
              <h4 className="font-semibold text-sm text-[var(--text-main)] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[var(--success)]" />
                <span>Official Contact &amp; Partnerships</span>
              </h4>
              <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] p-3.5 space-y-2">
                <p className="text-[var(--text-muted)]">
                  Official Email:{' '}
                  <a href={`mailto:${c.email}`} className="font-semibold text-[var(--primary-text)] hover:underline">
                    {c.email}
                  </a>
                </p>
                <p className="text-[var(--text-muted)] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{c.primaryPhone} / {c.secondaryPhone}</span>
                </p>
                <p className="text-[var(--text-muted)]">
                  Contact Form:{' '}
                  <a
                    href={c.contactUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[var(--primary-text)] hover:underline"
                  >
                    sectionsoft.com/contact
                  </a>
                </p>
                <div className="pt-2 border-t border-[var(--surface-border)] flex items-start gap-2 text-[var(--text-muted)] leading-relaxed">
                  <Award className="w-4 h-4 text-[var(--warning)] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[var(--text-main)]">CEGA Consortium:</strong> {c.cegaNote}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </SurfaceCard>

        {/* Structured Recruitment Workflow Documentation */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--primary-text)]" />
            <h2 className="text-[18px] font-semibold text-[var(--text-main)]">
              Recruitment Workflow Documentation
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {workflows.map((wf) => (
              <SurfaceCard key={wf.step} className="p-5 flex flex-col justify-between gap-4 hover:border-[var(--primary)]/50 transition-colors">
                <div className="space-y-2">
                  <span className="inline-block rounded-md bg-[var(--primary-subtle)] px-2 py-0.5 text-[11px] font-bold text-[var(--primary-text)]">
                    Step {wf.step}
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--text-main)]">{wf.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">{wf.body}</p>
                </div>
                <Link
                  href={wf.href}
                  className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary-text)] hover:underline"
                >
                  <span>{wf.action}</span>
                  <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </SurfaceCard>
            ))}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
