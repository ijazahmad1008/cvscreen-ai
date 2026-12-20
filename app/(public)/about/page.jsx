import React from 'react';
import Link from 'next/link';
import {
  Building2,
  Globe,
  Mail,
  Phone,
  MapPin,
  Users,
  Code2,
  Award,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  CircleArrowRight,
  Gamepad2,
  Smartphone,
  Layers,
  Palette,
  Box,
  Cpu
} from 'lucide-react';
import PublicNav from '@/components/layout/PublicNav';
import ApplicantShell from '@/components/layout/ApplicantShell';
import HelpDirectory from '@/components/about/HelpDirectory';
import BrandLogo from '@/components/ui/BrandLogo';
import LinkedInIcon from '@/components/ui/LinkedInIcon';
import { getCurrentUser } from '@/lib/auth/guards';
import COMPANY_PROFILE from '@/lib/data/companyProfile';

export const dynamic = 'force-dynamic';

const serviceIcons = [Code2, Smartphone, Gamepad2, Box, Palette, Cpu];

export default async function AboutAndHelpPage() {
  const user = await getCurrentUser();
  const c = COMPANY_PROFILE;

  const sections = (
    <>
        <section className="rounded-3xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 sm:p-10 shadow-soft">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-lg ring-2 ring-purple-500/30 bg-[#44267A] shrink-0">
                <img
                  src={c.logoPath}
                  alt="SectionSoft Official Logo"
                  className="w-full h-full object-cover block"
                />
              </div>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-200 border border-purple-200 dark:border-purple-700/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                  <Building2 className="w-3.5 h-3.5" />
                  Established {c.established} · {c.legalName}
                </span>
                <h1 className="text-3xl sm:text-4xl font-extrabold font-heading text-[var(--text-main)]">
                  About {c.brandName} &amp; Applicant Help
                </h1>
                <p className="text-sm text-[var(--text-muted)] max-w-2xl leading-relaxed">
                  {c.brandName} ({c.legalName}) combines software engineering with game development, mobile and web applications, 3D modeling, design, and media production for clients across Pakistan, Saudi Arabia, the United States, Europe, and the Middle East.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <a
                href={c.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#44267A] hover:bg-[#533094] text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-colors"
              >
                <Globe className="w-4 h-4" />
                <span>sectionsoft.com</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={c.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] hover:opacity-90 text-[var(--text-main)] px-4 py-2.5 text-xs font-bold transition-colors"
              >
                <LinkedInIcon className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                <span>Company LinkedIn</span>
              </a>
            </div>
          </div>

          {/* Mission, Vision, Values */}
          <div className="mt-8 grid md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-5 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">Our Mission</h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">{c.mission}</p>
            </div>
            <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-5 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">Our Vision</h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">{c.vision}</p>
            </div>
            <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-5 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Core Values</h2>
              <div className="flex flex-wrap gap-2 pt-1">
                {c.values.map((val) => (
                  <span
                    key={val}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-card)] border border-[var(--surface-border)] px-3 py-1 text-xs font-semibold text-[var(--text-main)]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    {val}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Executive Leadership */}
        <section className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">Management</p>
            <h2 className="text-2xl font-extrabold font-heading text-[var(--text-main)] mt-1">
              Executive Leadership
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Meet the leadership team driving engineering, operations, and digital innovation at {c.brandName}.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {c.leadership.map((exec) => (
              <div
                key={exec.name}
                className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 shadow-soft flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#44267A] text-amber-300 font-black text-base flex items-center justify-center shrink-0 shadow-sm">
                      {exec.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                    </div>
                    <div>
                      <span className="inline-block rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                        {exec.role}
                      </span>
                      <h3 className="text-base font-bold text-[var(--text-main)] mt-1">{exec.name}</h3>
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-subtle)]">{exec.title}</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{exec.summary}</p>
                </div>

                {exec.linkedin ? (
                  <a
                    href={exec.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] hover:border-blue-500/50 px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors"
                  >
                    <LinkedInIcon className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                    <span>View LinkedIn Profile</span>
                    <ExternalLink className="w-3 h-3 text-[var(--text-subtle)]" />
                  </a>
                ) : (
                  <a
                    href={c.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] hover:border-blue-500/50 px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] transition-colors"
                  >
                    <LinkedInIcon className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                    <span>SectionSoft Company Page</span>
                    <ExternalLink className="w-3 h-3 text-[var(--text-subtle)]" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Technical Delivery Teams */}
        <section className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">Engineering &amp; Production</p>
            <h2 className="text-2xl font-extrabold font-heading text-[var(--text-main)] mt-1">
              Technical Teams &amp; Department Leads
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Interns collaborate directly with specialized engineering, design, and media leads.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {c.technicalTeams.map((team) => (
              <div
                key={team.department}
                className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 shadow-soft space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[var(--text-main)] flex items-center gap-2">
                    <Users className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                    {team.department}
                  </h3>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">{team.members.length} listed</span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{team.stack}</p>
                <ul className="space-y-1.5 pt-2 border-t border-[var(--surface-border)]">
                  {team.members.map((member) => (
                    <li key={member} className="flex items-center gap-2 text-xs text-[var(--text-main)]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>{member}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Core Services & Portfolio Scale */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Capabilities &amp; Impact</p>
              <h2 className="text-2xl font-extrabold font-heading text-[var(--text-main)] mt-1">
                Core Services &amp; Reported Scale
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {c.technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-1 text-[11px] font-semibold text-[var(--text-main)]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {c.services.map((service, idx) => {
              const Icon = serviceIcons[idx % serviceIcons.length];
              return (
                <div
                  key={service.title}
                  className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 shadow-soft space-y-2"
                >
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-main)]">{service.title}</h3>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{service.description}</p>
                </div>
              );
            })}
          </div>

          {/* Reported Milestones + Clients + CEGA */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 shadow-soft space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-main)] flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500" />
                Reported Portfolio Scale
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {c.milestones.map((m) => (
                  <div key={m.label} className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-3.5 text-center">
                    <div className="text-xl font-black text-purple-700 dark:text-purple-300">{m.value}</div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{m.label}</div>
                  </div>
                ))}
              </div>
              <div className="pt-2 text-xs text-[var(--text-muted)]">
                <strong className="text-[var(--text-main)]">Published Game Portfolio Examples:</strong>{' '}
                {c.featuredGames.join(', ')}.
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 shadow-soft space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-main)] flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Notable Clients &amp; CEGA Partnership
              </h3>
              <div className="flex flex-wrap gap-2">
                {c.notableClients.map((client) => (
                  <span
                    key={client}
                    className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-bold text-[var(--text-main)]"
                  >
                    {client}
                  </span>
                ))}
              </div>
              <div className="rounded-xl border border-purple-200 dark:border-purple-800/60 bg-purple-50 dark:bg-purple-950/40 p-4 text-xs text-[var(--text-main)] leading-relaxed">
                <strong className="block text-purple-900 dark:text-purple-200 mb-1">
                  Centre of Excellence in Gaming &amp; Animation (CEGA)
                </strong>
                {c.cegaNote}
              </div>
            </div>
          </div>
        </section>

        {/* Campuses, Official Contact & Applicant Help */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 shadow-soft space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">Offices &amp; Campuses</p>
              <h2 className="text-xl font-extrabold font-heading text-[var(--text-main)] mt-1">
                Where to Find {c.brandName}
              </h2>
            </div>

            <div className="space-y-3">
              {c.offices.map((office) => (
                <div
                  key={office.region}
                  className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-4 flex items-start gap-3"
                >
                  <MapPin className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-main)]">{office.region}</span>
                      {office.primary && (
                        <span className="rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 px-2 py-0.5 text-[10px] font-bold">
                          Primary Campus
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">{office.address}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6 shadow-soft space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">Applicant Help &amp; Support</p>
                <h2 className="text-xl font-extrabold font-heading text-[var(--text-main)] mt-1 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-blue-600 dark:text-sky-400" />
                  Official Contact Channels
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  Need help with your internship application, CV upload, or interview scheduling? Reach out via our official SectionSoft channels below.
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <a
                  href={`mailto:${c.email}`}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-3 hover:border-blue-500/50 transition-colors"
                >
                  <Mail className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Official Email</div>
                    <div className="font-semibold text-[var(--text-main)]">{c.email}</div>
                  </div>
                </a>

                <div className="flex items-center gap-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-3">
                  <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Phone Numbers</div>
                    <div className="font-semibold text-[var(--text-main)]">
                      {c.primaryPhone} / {c.secondaryPhone}
                    </div>
                  </div>
                </div>

                <a
                  href={c.contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-3 hover:border-purple-500/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                    <div>
                      <div className="text-[10px] text-[var(--text-muted)] uppercase font-bold">Official Contact Form</div>
                      <div className="font-semibold text-[var(--text-main)]">sectionsoft.com/contact</div>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                </a>
              </div>
            </div>

            <Link
              href="/positions"
              className="group inline-flex items-center justify-center gap-2 w-full rounded-xl bg-[var(--primary)] px-4 py-3 text-xs font-bold text-white shadow-sm hover:opacity-95 transition"
            >
              <span>Explore Open Internships at SectionSoft</span>
              <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
    </>
  );

  // Applicants get the same Help & Directory page as the HR portal, inside their own shell.
  if (user?.role === 'applicant') {
    const applicantWorkflows = [
      {
        step: '01',
        title: 'Complete Your Profile',
        body: 'Add your contact details, education and skills once in Profile - every internship application is pre-filled from it.',
        href: '/profile',
        action: 'Open Profile',
      },
      {
        step: '02',
        title: 'Upload Your CV',
        body: 'Attach your latest PDF or DOCX resume. It is verified, stored securely, and used to auto-fill your applications.',
        href: '/resume',
        action: 'Manage Resume',
      },
      {
        step: '03',
        title: 'Explore & Apply for Internships',
        body: 'Browse open internships, open a position you like, and submit an application using your saved details.',
        href: '/positions',
        action: 'Explore Internships',
      },
      {
        step: '04',
        title: 'Track Your Applications',
        body: 'Follow each application from submission through review, shortlisting, interviews, and the final decision.',
        href: '/applications',
        action: 'My Applications',
      },
      {
        step: '05',
        title: 'Public Tracking Lookup',
        body: 'Check an application status with your tracking ID and email, even without signing in.',
        href: '/track',
        action: 'Track Application',
      },
      {
        step: '06',
        title: 'Manage Account & Settings',
        body: 'Adjust notification preferences, privacy options, and account settings for your applicant workspace.',
        href: '/settings',
        action: 'Open Settings',
      },
    ];

    return (
      <ApplicantShell user={user}>
        <HelpDirectory
          breadcrumbs={[{ label: 'Applicant', href: '/' }, { label: 'About & Help' }]}
          title="About & Help"
          description={`Official ${c.legalName} leadership directory, technical department leads, campus contacts, and application guidance.`}
          workflows={applicantWorkflows}
          workflowTitle="Application Workflow Guide"
        />
      </ApplicantShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)] transition-colors">
      <PublicNav user={user} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-10 space-y-10">
        {sections}
      </main>

      <footer className="bg-[#0B1530] text-slate-300 py-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <BrandLogo href="/" light={true} size="sm" />
          <div className="text-slate-400">
            &copy; {new Date().getFullYear()} {c.legalName}. Islamabad Campus &amp; Global Offices.
          </div>
        </div>
      </footer>
    </div>
  );
}
