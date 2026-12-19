import React from 'react';
import PositionsClient from '@/components/positions/PositionsClient';
import ApplicantShell from '@/components/layout/ApplicantShell';
import { getCurrentUser } from '@/lib/auth/guards';
import { positionsRepository } from '@/lib/repositories';

export const dynamic = 'force-dynamic';

export default async function PositionsPage({ searchParams }) {
  searchParams = await searchParams;
  const user = await getCurrentUser();
  const positions = await positionsRepository.getAll();

  const content = (
    <PositionsClient
      user={user}
      embedded={user?.role === 'applicant'}
      positions={(positions || []).filter((position) => ['open', 'active'].includes(String(position.status || '').toLowerCase()))}
      initialFilters={{
        q: typeof searchParams?.q === 'string' ? searchParams.q : '',
        mode: typeof searchParams?.mode === 'string' ? searchParams.mode : 'all',
        dept: typeof searchParams?.dept === 'string' ? searchParams.dept : 'all',
        duration: typeof searchParams?.duration === 'string' ? searchParams.duration : 'all',
      }}
    />
  );
  return user?.role === 'applicant' ? <ApplicantShell user={user}>{content}</ApplicantShell> : content;
}
