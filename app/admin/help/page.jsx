import Link from 'next/link';
import { Globe } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import HelpDirectory from '@/components/about/HelpDirectory';
import { getCurrentUser } from '@/lib/auth/guards';
import COMPANY_PROFILE from '@/lib/data/companyProfile';
import { HR_BTN_SECONDARY } from '@/components/admin/AdminUI';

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
      body: 'Inspect candidate match scores, highlighted CV text evidence, and manual review flags from Screening Results or Candidate Dossier.',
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
      <HelpDirectory
        breadcrumbs={[{ label: 'Administration', href: '/admin/dashboard' }, { label: 'Help & Directory' }]}
        title="Help, Company Profile & Directory"
        description={`Official ${c.legalName} leadership directory, technical department leads, campus contacts, and HR workflow documentation.`}
        actions={
          <Link href="/about" className={HR_BTN_SECONDARY}>
            <Globe className="w-4 h-4" />
            <span>Public Company Profile</span>
          </Link>
        }
        workflows={workflows}
        workflowTitle="Recruitment Workflow Documentation"
      />
    </AdminShell>
  );
}
