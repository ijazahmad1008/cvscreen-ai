'use client';

import React, { useState } from 'react';
import {
  FileText,
  Users,
  Calendar,
  Sparkles,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  UploadCloud,
  Layers,
  ArrowRight
} from 'lucide-react';

import Button from '../../components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/Card';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import ScoreBadge from '../../components/ui/ScoreBadge';
import AvatarInitials from '../../components/ui/AvatarInitials';
import SkillChip from '../../components/ui/SkillChip';
import StatCard from '../../components/ui/StatCard';
import ProgressRing from '../../components/ui/ProgressRing';
import Stepper from '../../components/ui/Stepper';
import Timeline from '../../components/ui/Timeline';
import Dropzone from '../../components/ui/Dropzone';
import Modal from '../../components/ui/Modal';
import { ToastProvider, useToast } from '../../components/ui/Toast';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import Tabs from '../../components/ui/Tabs';
import { Skeleton, SkeletonCard, SkeletonText } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import ThemeToggle from '../../components/ui/ThemeToggle';
import BrandLogo from '../../components/ui/BrandLogo';
import PublicNav from '../../components/layout/PublicNav';
import ApplicantShell from '../../components/layout/ApplicantShell';
import AdminShell from '../../components/layout/AdminShell';

function DemoContent() {
  const toast = useToast();
  const [selectedShell, setSelectedShell] = useState('none');
  const [currentStep, setCurrentStep] = useState(2);
  const [activeTab, setActiveTab] = useState('all');
  const [activeUnderlineTab, setActiveUnderlineTab] = useState('overview');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sampleFile, setSampleFile] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [skills, setSkills] = useState(['React', 'Node.js', 'Python', 'Tailwind CSS', 'TypeScript', 'Machine Learning']);

  const timelineItems = [
    {
      id: 1,
      title: 'Application Submitted',
      date: 'Oct 21, 2025 • 10:24 AM',
      description: 'Your CV and application were successfully received.',
      status: 'completed',
    },
    {
      id: 2,
      title: 'AI Screening',
      date: 'Oct 21, 2025 • 04:32 PM',
      description: 'System extracted credentials and computed skill match profile.',
      status: 'completed',
    },
    {
      id: 3,
      title: 'Shortlisted',
      date: 'Oct 22, 2025 • 11:15 AM',
      description: 'Reviewer moved your profile to the position shortlist.',
      status: 'completed',
    },
    {
      id: 4,
      title: 'Interview Scheduled',
      date: 'Oct 24, 2025 • 02:00 PM',
      description: 'Technical discussion scheduled via Google Meet.',
      status: 'upcoming',
      icon: Calendar,
    },
    {
      id: 5,
      title: 'Final Decision',
      date: null,
      description: 'HR will post the final outcome once interviews conclude.',
      status: 'pending',
    },
  ];

  const handleRemoveSkill = (skillToRemove) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
    toast.info(`Removed skill: ${skillToRemove}`);
  };

  const mainShowcase = (
    <div className="space-y-12 pb-16">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BrandLogo size="md" />
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)]">
              Design System Showcase
            </span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Component library, color tokens, and responsive layout shells for CVScreen AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--surface-muted)] border border-[var(--surface-border)] text-xs font-semibold">
            <span className="px-2 text-[var(--text-muted)]">Shell View:</span>
            <button
              type="button"
              onClick={() => setSelectedShell('none')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                selectedShell === 'none' ? 'bg-[var(--surface-card)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              Standalone
            </button>
            <button
              type="button"
              onClick={() => setSelectedShell('applicant')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                selectedShell === 'applicant' ? 'bg-[var(--surface-card)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              Applicant Shell
            </button>
            <button
              type="button"
              onClick={() => setSelectedShell('admin')}
              className={`px-2.5 py-1 rounded-lg transition-colors ${
                selectedShell === 'admin' ? 'bg-[var(--surface-card)] text-[var(--primary)] shadow-sm' : 'text-[var(--text-muted)]'
              }`}
            >
              Admin Shell
            </button>
          </div>
          <ThemeToggle />
        </div>
      </div>

      {/* 1. Stat Cards (KPIs) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
            1. Stat Cards (HR Metrics)
          </h2>
          <span className="text-xs text-[var(--text-muted)]">As seen in Mockup 5 &amp; 7</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Applications"
            value="248"
            icon={FileText}
            trend="12%"
            trendType="up"
            variant="blue"
          />
          <StatCard
            title="Shortlisted"
            value="48"
            icon={Bookmark}
            trend="20%"
            trendType="up"
            variant="green"
          />
          <StatCard
            title="In Review"
            value="37"
            icon={Sparkles}
            trend="8%"
            trendType="up"
            variant="amber"
          />
          <StatCard
            title="Rejected"
            value="163"
            icon={Users}
            trend="5%"
            trendType="down"
            variant="red"
          />
        </div>
      </section>

      {/* 2. Progress Ring & Timeline */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
            2. Match Score Ring &amp; Application Timeline
          </h2>
          <span className="text-xs text-[var(--text-muted)]">As seen in Mockup 2</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="flex flex-col gap-4">
            <ProgressRing value={92} title="AI Match Score" subtitle="Great Match!" />
            <ProgressRing value={68} title="Indicative Match" subtitle="Fair Match" />
          </div>

          <div className="lg:col-span-2 bg-[var(--surface-card)] p-6 rounded-2xl border border-[var(--surface-border)] shadow-soft">
            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)] mb-6">
              Application Progress Timeline
            </h3>
            <Timeline items={timelineItems} />
          </div>
        </div>
      </section>

      {/* 3. 5-Step Application Stepper */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
            3. Multi-Step Form Stepper
          </h2>
          <span className="text-xs text-[var(--text-muted)]">Click step to test interactive state</span>
        </div>

        <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
          <Stepper currentStep={currentStep} onStepClick={(s) => setCurrentStep(s)} />
          <div className="flex items-center justify-between pt-4 border-t border-[var(--surface-border)]">
            <Button
              variant="outline"
              size="sm"
              disabled={currentStep <= 1}
              onClick={() => setCurrentStep(currentStep - 1)}
            >
              Previous Step
            </Button>
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              Current Step: {currentStep} of 5
            </span>
            <Button
              variant="primary"
              size="sm"
              disabled={currentStep >= 5}
              onClick={() => setCurrentStep(currentStep + 1)}
            >
              Next Step
            </Button>
          </div>
        </div>
      </section>

      {/* 4. Dropzone & File Upload Preview */}
      <section className="space-y-4">
        <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
          4. CV Upload Dropzone
        </h2>
        <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft">
          <Dropzone
            file={sampleFile}
            onFileSelect={(f) => {
              setSampleFile(f);
              toast.success(`Selected file: ${f.name}`);
            }}
            onFileRemove={() => {
              setSampleFile(null);
              toast.info('File removed');
            }}
          />
        </div>
      </section>

      {/* 5. Buttons, Badges & Score Badges */}
      <section className="space-y-4">
        <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
          5. Buttons, Status Badges &amp; Score Chips
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Buttons */}
          <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)]">
              Button Variants &amp; States
            </h3>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="primary" isLoading={true}>Loading</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
            </div>
          </div>

          {/* Badges */}
          <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)]">
              Status Badges (SPEC Section 11)
            </h3>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status="submitted" />
              <StatusBadge status="ai_screening" />
              <StatusBadge status="in_review" />
              <StatusBadge status="shortlisted" />
              <StatusBadge status="interview" />
              <StatusBadge status="selected" />
              <StatusBadge status="rejected" />
            </div>

            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)] pt-2">
              Score Badges (SPEC Section 12)
            </h3>
            <div className="flex flex-wrap gap-2">
              <ScoreBadge score={92} />
              <ScoreBadge score={74} />
              <ScoreBadge score={48} />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Skills, Avatars, Tabs & Interactive Toasts */}
      <section className="space-y-4">
        <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
          6. Interactive UI Controls &amp; Feedback
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Skills & Avatars */}
          <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)]">
              Skill Chips (Removable)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {skills.map((skill) => (
                <SkillChip
                  key={skill}
                  name={skill}
                  onRemove={handleRemoveSkill}
                />
              ))}
            </div>

            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)] pt-2">
              Avatar Initials
            </h3>
            <div className="flex items-center gap-3">
              <AvatarInitials name="Ali Raza" size="xs" />
              <AvatarInitials name="Sarah Khan" size="sm" />
              <AvatarInitials name="Ijaz Ahmad" size="md" />
              <AvatarInitials name="Muhammad Usman" size="lg" />
              <AvatarInitials name="Ayesha Tariq" size="xl" />
            </div>
          </div>

          {/* Toasts & Modal */}
          <div className="p-6 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft space-y-4">
            <h3 className="text-sm font-semibold font-heading text-[var(--text-main)]">
              Toasts &amp; Dialog Modal
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toast.success('Application submitted successfully!')}
              >
                Success Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toast.error('Failed to parse CV text. Retrying...')}
              >
                Error Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toast.warning('Application pending review for 48h.')}
              >
                Warning Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toast.info('New screening results available.')}
              >
                Info Toast
              </Button>
            </div>

            <div className="pt-2">
              <Button variant="primary" onClick={() => setIsModalOpen(true)}>
                Open Sample Modal
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Data Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
            7. Candidates Table &amp; Tabs
          </h2>
          <Tabs
            tabs={[
              { id: 'all', label: 'All', count: 248 },
              { id: 'shortlisted', label: 'Shortlisted', count: 48 },
              { id: 'in_review', label: 'In Review', count: 37 },
              { id: 'rejected', label: 'Rejected', count: 163 },
            ]}
            activeTab={activeTab}
            onChange={(t) => setActiveTab(t)}
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow hover={false}>
              <TableHead>Candidate</TableHead>
              <TableHead>Applied Position</TableHead>
              <TableHead>AI Match</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Applied Date</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>
                <div className="flex items-center gap-3">
                  <AvatarInitials name="Ali Raza" size="sm" />
                  <div>
                    <div className="font-semibold text-[var(--text-main)]">Ali Raza</div>
                    <div className="text-[11px] text-[var(--text-muted)]">ali.raza@example.com</div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-medium">Full Stack Developer</TableCell>
              <TableCell><ScoreBadge score={92} /></TableCell>
              <TableCell><StatusBadge status="shortlisted" /></TableCell>
              <TableCell className="text-[var(--text-muted)]">Oct 24, 2025</TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm">View</Button>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell>
                <div className="flex items-center gap-3">
                  <AvatarInitials name="Ayesha Khan" size="sm" />
                  <div>
                    <div className="font-semibold text-[var(--text-main)]">Ayesha Khan</div>
                    <div className="text-[11px] text-[var(--text-muted)]">ayesha@example.com</div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-medium">Frontend Developer</TableCell>
              <TableCell><ScoreBadge score={87} /></TableCell>
              <TableCell><StatusBadge status="in_review" /></TableCell>
              <TableCell className="text-[var(--text-muted)]">Oct 23, 2025</TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm">View</Button>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell>
                <div className="flex items-center gap-3">
                  <AvatarInitials name="Usman Tariq" size="sm" />
                  <div>
                    <div className="font-semibold text-[var(--text-main)]">Usman Tariq</div>
                    <div className="text-[11px] text-[var(--text-muted)]">usman@example.com</div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-medium">Backend Developer</TableCell>
              <TableCell><ScoreBadge score={76} /></TableCell>
              <TableCell><StatusBadge status="interview" /></TableCell>
              <TableCell className="text-[var(--text-muted)]">Oct 22, 2025</TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm">View</Button>
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell>
                <div className="flex items-center gap-3">
                  <AvatarInitials name="Sara Ahmed" size="sm" />
                  <div>
                    <div className="font-semibold text-[var(--text-main)]">Sara Ahmed</div>
                    <div className="text-[11px] text-[var(--text-muted)]">sara@example.com</div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-medium">UI/UX Designer</TableCell>
              <TableCell><ScoreBadge score={58} /></TableCell>
              <TableCell><StatusBadge status="rejected" /></TableCell>
              <TableCell className="text-[var(--text-muted)]">Oct 21, 2025</TableCell>
              <TableCell className="text-right">
                <Button variant="outline" size="sm">View</Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <Pagination
          currentPage={currentPage}
          totalPages={5}
          totalItems={48}
          pageSize={10}
          onPageChange={(p) => setCurrentPage(p)}
        />
      </section>

      {/* 8. Skeleton, Empty & Error States */}
      <section className="space-y-4">
        <h2 className="text-base font-bold font-heading text-[var(--text-main)]">
          8. Feedback States (Loading, Empty &amp; Error)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SkeletonCard />
          <EmptyState
            title="No Shortlisted Candidates"
            description="Adjust screening criteria or review pending applications."
            actionLabel="View All Candidates"
            onAction={() => toast.info('Redirecting to candidates...')}
          />
          <ErrorState
            title="Failed to Load Positions"
            description="Connection timed out while fetching position repositories."
            onRetry={() => toast.success('Retrying connection...')}
          />
        </div>
      </section>

      {/* Sample Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Candidate Screening Assessment"
        description="Review AI score breakdown and candidate summary."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setIsModalOpen(false);
                toast.success('Candidate moved to Shortlist!');
              }}
            >
              Shortlist Candidate
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs text-[var(--text-muted)]">
          <p className="leading-relaxed">
            The candidate demonstrates strong alignment with required technical competencies (React, Next.js, Node.js). Education and coursework match internship prerequisites.
          </p>
          <div className="p-3 rounded-xl bg-[var(--surface-muted)] flex items-center justify-between">
            <span className="font-semibold text-[var(--text-main)]">Composite Score:</span>
            <ScoreBadge score={92} />
          </div>
        </div>
      </Modal>
    </div>
  );

  if (selectedShell === 'applicant') {
    return (
      <ApplicantShell user={{ name: 'Ijaz Ahmad', email: 'ijaz@example.com', role: 'Applicant' }}>
        {mainShowcase}
      </ApplicantShell>
    );
  }

  if (selectedShell === 'admin') {
    return (
      <AdminShell user={{ name: 'Sarah Khan', email: 'hr@cvscreen.ai', role: 'HR Manager' }}>
        {mainShowcase}
      </AdminShell>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)]">
      <PublicNav />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {mainShowcase}
      </main>
    </div>
  );
}

export default function DemoPage() {
  return (
    <ToastProvider>
      <DemoContent />
    </ToastProvider>
  );
}
