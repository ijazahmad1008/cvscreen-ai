import React from 'react';
import LandingPageClient from '@/components/landing/LandingPageClient';
import ApplicantShell from '@/components/layout/ApplicantShell';
import ApplicantDashboard from '@/components/applicant/ApplicantDashboard';
import { getCurrentUser } from '@/lib/auth/guards';
import { positionsRepository, applicationsRepository, portalRepository } from '@/lib/repositories';
export const dynamic = 'force-dynamic';
export default async function HomePage() {
  const user = await getCurrentUser();
  if (user?.role === 'applicant') {
    const [positions, applications] = await Promise.all([positionsRepository.getActive(), applicationsRepository.getByUserId(user.id)]);
    const enriched = (applications || []).map(a => ({...a, position:(positions||[]).find(p=>String(p.id)===String(a.positionId)) || null}));
    return <ApplicantShell user={user}><ApplicantDashboard user={user} applications={enriched} positions={positions||[]}/></ApplicantShell>;
  }
  const [positions, allApplications, portalContent] = await Promise.all([
    positionsRepository.getActive(),
    applicationsRepository.getAll(),
    portalRepository.get(),
  ]);
  return <LandingPageClient user={user} positions={positions || []} totalApplicationsCount={allApplications ? allApplications.length : 0} portalContent={portalContent} />;
}
