'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  CheckCircle2,
  CircleArrowRight,
  Code,
  Smartphone,
  Gamepad2,
  Box,
  Palette,
  Cpu,
  Megaphone,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Globe,
  ExternalLink,
  Briefcase,
  Banknote,
  Layers,
  Award,
  UserPlus
} from 'lucide-react';
import Button from '@/components/ui/Button';
import PublicNav from '@/components/layout/PublicNav';
import BrandLogo from '@/components/ui/BrandLogo';
import LinkedInIcon from '@/components/ui/LinkedInIcon';
import Modal from '@/components/ui/Modal';
import COMPANY_PROFILE from '@/lib/data/companyProfile';

const ANNOUNCEMENTS = [
  {
    title: 'Spring 2026 Internship Applications Open',
    date: 'Dec 15, 2026',
    tag: 'Priority',
    detail: 'Submit your updated PDF or DOCX resume before the deadline to be included in the first review batch.',
  },
  {
    title: 'Application Review & Shortlisting Schedule',
    date: 'Dec 22, 2026',
    tag: 'Update',
    detail: 'Shortlisted candidates will receive interview invitations via email and portal notifications.',
  },
];

const UPCOMING_ACTIVITIES = [
  {
    title: 'Live Career Q&A & Orientation Session',
    date: 'Dec 20, 2026',
    time: '3:00 PM PKT',
    mode: 'Online Webinar',
  },
  {
    title: 'Technical Interview Window',
    date: 'Dec 26 to Dec 30, 2026',
    time: '10:00 AM to 5:00 PM',
    mode: 'Remote / Hybrid',
  },
];

const SERVICE_ICONS = [Code, Smartphone, Gamepad2, Box, Palette, Cpu];

export default function LandingPageClient({ user, positions = [], portalContent = null }) {
  const [announcementOpen, setAnnouncementOpen] = useState(false);

  const openPositions = Array.isArray(positions)
    ? positions.filter((p) => ['open', 'active'].includes(String(p.status || 'open').toLowerCase()))
    : [];
  const announcementsList = Array.isArray(portalContent?.announcements) ? portalContent.announcements : ANNOUNCEMENTS;
  const activitiesList = Array.isArray(portalContent?.upcomingActivities) ? portalContent.upcomingActivities : UPCOMING_ACTIVITIES;
  const featuredActivity = activitiesList[0] || { title: 'No upcoming activities yet', date: '', time: '', mode: '' };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)] transition-colors">
      <PublicNav user={user} />

      {/* ========================================================= */}
      {/* 1. HERO SECTION                                           */}
      {/* ========================================================= */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-20 border-b border-[var(--surface-border)]/60">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[380px] bg-gradient-to-tr from-purple-500/10 via-blue-400/10 to-teal-400/10 blur-3xl pointer-events-none -z-0" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-300/70 dark:border-purple-700/60 bg-purple-50 dark:bg-purple-950/50 px-3.5 py-1.5 text-xs font-bold text-purple-900 dark:text-purple-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>
                  {openPositions.length} Open {openPositions.length === 1 ? 'Internship' : 'Internships'} at {COMPANY_PROFILE.brandName}
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold font-heading tracking-tight text-[var(--text-main)] leading-[1.12]">
                Your Skills Deserve <br className="hidden sm:inline" />
                the{' '}
                <span className="bg-gradient-to-r from-[#44267A] via-[var(--primary)] to-teal-500 dark:from-purple-400 dark:via-sky-400 dark:to-emerald-400 bg-clip-text text-transparent">
                  Right Opportunity
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[var(--text-muted)] max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
                Explore live internship opportunities at {COMPANY_PROFILE.brandName} (Islamabad) across Software Engineering, Mobile Apps, Game Development, 3D Art, and Digital Media. Work on real production products alongside experienced engineering leads.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-2">
                <Link href="/positions" className="w-full sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    iconLeading={Search}
                    iconTrailing={CircleArrowRight}
                    className="w-full sm:w-auto shadow-lg shadow-blue-500/25 px-6"
                  >
                    Explore Internships
                  </Button>
                </Link>

                <Link href={user ? '/applications' : '/signup'} className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    iconLeading={user ? Briefcase : UserPlus}
                    className="w-full sm:w-auto bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] text-[var(--text-main)] border-[var(--surface-border)] px-6"
                  >
                    {user ? 'My Applications' : 'Create Account'}
                  </Button>
                </Link>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2.5 text-xs font-medium text-[var(--text-muted)]">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Bahria Town Phase 4, Islamabad</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Hands-On Industry Mentorship</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Direct HR Review</span>
                </div>
              </div>
            </div>

            {/* Right Column: Clean Corporate Hero Photo (Zero Overlapping Popups) */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl overflow-hidden border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-xl">
                <img
                  src="/images/company-hero.jpg"
                  alt="SectionSoft engineering team collaborating in a modern office"
                  className="w-full aspect-[16/10] object-cover block"
                />
              </div>
            </div>
          </div>

          {/* Dedicated Non-Overlapping Important Announcements & Upcoming Activity Bar */}
          <div className="mt-10 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-4 sm:p-5 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    <Calendar className="w-3 h-3" />
                    Upcoming Activity
                  </span>
                  <span className="text-sm font-bold text-[var(--text-main)] truncate">
                    {featuredActivity.title}
                  </span>
                </div>
                {[featuredActivity.date, featuredActivity.time, featuredActivity.mode].filter(Boolean).length > 0 && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-[var(--primary-text)]" />
                    <span>{[featuredActivity.date, featuredActivity.time, featuredActivity.mode].filter(Boolean).join(' · ')}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAnnouncementOpen(true)}
              className="group inline-flex items-center justify-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl bg-[#44267A] hover:bg-[#533094] text-white transition shadow-sm shrink-0"
            >
              <Megaphone className="w-3.5 h-3.5 text-amber-300" />
              <span>Important Announcement</span>
              <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. CURRENTLY OPEN INTERNSHIPS (100% REAL LIVE DATA)       */}
      {/* ========================================================= */}
      <section className="py-16 bg-[var(--surface-card)] border-b border-[var(--surface-border)]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Careers at {COMPANY_PROFILE.brandName} · Live Openings
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-[var(--text-main)] mt-1">
                Currently Open Internships ({openPositions.length})
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1">
                Showing only active internship positions currently accepting applications at {COMPANY_PROFILE.brandName}.
              </p>
            </div>
            <Link
              href="/positions"
              className="group text-xs font-semibold text-[var(--primary-text)] hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>View All Positions</span>
              <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {openPositions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--surface-border)] bg-[var(--bg-app)] p-10 text-center space-y-2">
              <Briefcase className="w-8 h-8 mx-auto text-[var(--text-subtle)]" />
              <h3 className="text-base font-bold text-[var(--text-main)]">No Open Internships Right Now</h3>
              <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                All current internship cycles are closed. Check back soon or contact {COMPANY_PROFILE.email} for upcoming intake schedules.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {openPositions.map((pos) => (
                <article
                  key={pos.id}
                  className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-6 shadow-soft flex flex-col justify-between gap-5 hover:border-purple-500/50 transition-colors"
                >
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-200 border border-purple-200 dark:border-purple-700/60 px-3 py-0.5 text-[11px] font-bold">
                          {pos.department || 'Internship'}
                        </span>
                        <span className="rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200 px-2.5 py-0.5 text-[11px] font-bold">
                          Open Now
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[var(--text-muted)]">
                        {pos.workMode || 'On-site'}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg sm:text-xl font-extrabold font-heading text-[var(--text-main)]">
                        {pos.title}
                      </h3>
                      {pos.description && (
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 leading-relaxed line-clamp-2">
                          {pos.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[var(--text-muted)]">
                      {pos.location && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                          <span>{pos.location}</span>
                        </span>
                      )}
                      {pos.duration && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                          <span>{pos.duration}</span>
                        </span>
                      )}
                      {pos.stipend && (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                          <Banknote className="w-3.5 h-3.5" />
                          <span>{pos.stipend}</span>
                        </span>
                      )}
                      {pos.deadline && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                          <span>Deadline: {pos.deadline}</span>
                        </span>
                      )}
                    </div>

                    {Array.isArray(pos.requiredSkills) && pos.requiredSkills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {pos.requiredSkills.slice(0, 6).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-main)]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href={`/positions/${pos.id}`}
                      className="text-xs font-bold text-[var(--primary-text)] hover:underline"
                    >
                      View Full Details
                    </Link>
                    <Link
                      href={`/apply/${pos.id}`}
                      prefetch={false}
                      className="group inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] hover:opacity-95 px-4 py-2 text-xs font-bold text-white shadow-sm transition"
                    >
                      <span>Apply Now</span>
                      <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 3. SECTIONSOFT CAPABILITIES & TECH PORTFOLIO              */}
      {/* ========================================================= */}
      <section className="py-16 border-b border-[var(--surface-border)]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                What We Build at {COMPANY_PROFILE.brandName}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-[var(--text-main)] mt-1">
                Core Engineering &amp; Creative Domains
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-2xl">
                Explore the official service verticals and production technologies from sectionsoft.com.
              </p>
            </div>
            <a
              href={COMPANY_PROFILE.servicesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group text-xs font-semibold text-[var(--primary-text)] hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Explore sectionsoft.com/services</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {COMPANY_PROFILE.services.map((service, idx) => {
              const Icon = SERVICE_ICONS[idx % SERVICE_ICONS.length];
              return (
                <div
                  key={service.title}
                  className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 shadow-soft space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-300 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold font-heading text-[var(--text-main)]">{service.title}</h3>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{service.description}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-bold text-[var(--text-muted)] mr-1">Production Stack:</span>
            {COMPANY_PROFILE.technologies.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-1 text-xs font-semibold text-[var(--text-main)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 6. ABOUT SECTIONSOFT & EXECUTIVE LEADERSHIP               */}
      {/* ========================================================= */}
      <section className="py-16 bg-[var(--surface-card)] border-b border-[var(--surface-border)]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                {COMPANY_PROFILE.legalName} · Established {COMPANY_PROFILE.established}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-heading text-[var(--text-main)] mt-1">
                Executive Leadership &amp; Global Impact
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 max-w-2xl">
                {COMPANY_PROFILE.mission}
              </p>
            </div>
            <Link
              href="/about"
              className="group text-xs font-semibold text-[var(--primary-text)] hover:underline inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Full Company Profile &amp; Teams</span>
              <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          {/* Executive Leadership Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {COMPANY_PROFILE.leadership.map((exec) => (
              <div
                key={exec.name}
                className="p-5 rounded-2xl bg-[var(--bg-app)] border border-[var(--surface-border)] shadow-soft flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#44267A] text-amber-300 font-black text-sm flex items-center justify-center shrink-0">
                      {exec.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                    </div>
                    <div>
                      <span className="inline-block rounded-full bg-purple-100 text-purple-900 dark:bg-purple-950/70 dark:text-purple-200 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        {exec.role}
                      </span>
                      <h3 className="text-sm font-bold text-[var(--text-main)] mt-0.5">{exec.name}</h3>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{exec.summary}</p>
                </div>
                <a
                  href={exec.linkedin || COMPANY_PROFILE.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-sky-300 hover:underline"
                >
                  <LinkedInIcon className="w-3.5 h-3.5" />
                  <span>{exec.linkedin ? 'LinkedIn Profile' : 'SectionSoft on LinkedIn'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>

          {/* Reported Scale + Notable Clients */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {COMPANY_PROFILE.milestones.slice(0, 4).map((m) => (
              <div key={m.label} className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-4 text-center shadow-sm">
                <div className="text-2xl font-black text-purple-700 dark:text-purple-300">{m.value}</div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">{m.label}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs text-[var(--text-muted)] leading-relaxed">
                <strong className="text-[var(--text-main)]">Notable Clients &amp; Initiatives:</strong>{' '}
                {COMPANY_PROFILE.notableClients.join(', ')} · {COMPANY_PROFILE.cegaNote}
              </div>
            </div>
            <Link
              href="/about"
              className="group inline-flex items-center gap-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] px-4 py-2 text-xs font-bold text-[var(--text-main)] hover:border-purple-500/50 shrink-0"
            >
              <Layers className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>View Teams &amp; Help</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* 7. DARK FOOTER                                            */}
      {/* ========================================================= */}
      <footer className="bg-[#0B1530] text-slate-300 pt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-slate-800">
            {/* Brand column */}
            <div className="lg:col-span-2 space-y-4">
              <BrandLogo href="/" light={true} size="lg" showTagline={true} tagline="Internship & Careers Portal" />
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Official Internship and Careers Portal of {COMPANY_PROFILE.legalName} (Established {COMPANY_PROFILE.established}). Combining software engineering, game development, mobile apps, and 3D design.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={COMPANY_PROFILE.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 transition"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>sectionsoft.com</span>
                </a>
                <a
                  href={COMPANY_PROFILE.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200 transition"
                >
                  <LinkedInIcon className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Quick Links</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><Link href="/" className="hover:text-white transition">Home</Link></li>
                <li><Link href="/positions" className="hover:text-white transition">Explore Internships</Link></li>
                <li><Link href="/applications" className="hover:text-white transition">My Applications</Link></li>
                <li><Link href="/track" className="hover:text-white transition">Track Application</Link></li>
                <li><Link href="/about" className="hover:text-white transition">About SectionSoft &amp; Help</Link></li>
              </ul>
            </div>

            {/* Company & Services */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Company</h4>
              <ul className="space-y-2 text-xs text-slate-400">
                <li><a href={COMPANY_PROFILE.website} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">Official Website</a></li>
                <li><a href={COMPANY_PROFILE.servicesUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">Services Portfolio</a></li>
                <li><a href={COMPANY_PROFILE.gamesUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">Game Development</a></li>
                <li><a href={COMPANY_PROFILE.contactUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition">Contact SectionSoft</a></li>
              </ul>
            </div>

            {/* Contact & Campus */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Islamabad Campus &amp; Contact</h4>
              <div className="text-xs text-slate-400 space-y-2 leading-relaxed">
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>First Floor, 29A, Civic Center, Bahria Town Phase 4, Islamabad</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <a href={`mailto:${COMPANY_PROFILE.email}`} className="hover:text-white transition">{COMPANY_PROFILE.email}</a>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{COMPANY_PROFILE.primaryPhone}</span>
                </div>
                <div className="text-[11px] text-slate-500">
                  Global Office: Riyadh, Saudi Arabia
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              &copy; {new Date().getFullYear()} {COMPANY_PROFILE.legalName}. All rights reserved.
            </div>
            <div className="flex items-center gap-4 text-xs">
              <Link href="/about" className="hover:text-slate-300 transition">About &amp; Help</Link>
              <span>&bull;</span>
              <a href={COMPANY_PROFILE.contactUrl} target="_blank" rel="noopener noreferrer" className="hover:text-slate-300 transition">Contact</a>
            </div>
          </div>
        </div>
      </footer>

      <Modal
        isOpen={announcementOpen}
        onClose={() => setAnnouncementOpen(false)}
        title="Important Announcements & Upcoming Activities"
        description="Latest intake notices, deadlines, and scheduled events for SectionSoft applicants."
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setAnnouncementOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-[var(--surface-border)] text-[var(--text-main)] hover:bg-[var(--surface-card)] transition-colors"
            >
              Close
            </button>
            <Link
              href="/positions"
              onClick={() => setAnnouncementOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--primary)] text-white hover:opacity-90 transition"
            >
              Explore Internships
            </Link>
          </>
        }
      >
        <div className="space-y-5">
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Megaphone className="w-3.5 h-3.5 text-amber-500" />
              Important Announcements
            </h4>
            {announcementsList.map((item) => (
              <div
                key={item.id || item.title}
                className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-main)]">{item.title}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    {item.tag}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{item.detail}</p>
                <div className="text-[10px] text-[var(--text-subtle)]">{item.date}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              <Calendar className="w-3.5 h-3.5 text-[var(--primary-text)]" />
              Upcoming Activities
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activitiesList.map((activity) => (
                <div
                  key={activity.id || activity.title}
                  className="rounded-xl border border-[var(--surface-border)] bg-[var(--bg-app)] p-3.5 space-y-1.5"
                >
                  <div className="text-xs font-bold text-[var(--text-main)]">{activity.title}</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Calendar className="w-3 h-3 text-[var(--primary-text)] shrink-0" />
                    <span>{activity.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <Clock className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>{[activity.time, activity.mode].filter(Boolean).join(' · ')}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
