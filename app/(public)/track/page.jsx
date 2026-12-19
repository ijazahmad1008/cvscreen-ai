import React from 'react';
import TrackClient from '@/components/track/TrackClient';
import { getCurrentUser } from '@/lib/auth/guards';

export const dynamic = 'force-dynamic';

export default async function TrackPage() {
  const user = await getCurrentUser();
  return <TrackClient user={user} />;
}
