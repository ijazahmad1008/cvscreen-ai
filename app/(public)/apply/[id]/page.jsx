import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth/guards';
import { positionsRepository, applicationsRepository } from '@/lib/repositories';
import ApplyWizard from '@/components/apply/ApplyWizard';

export const dynamic = 'force-dynamic';

export default async function ApplyPage({ params }) { params = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?expired=1&redirect=${encodeURIComponent(`/apply/${params.id}`)}`);
  const position = await positionsRepository.getById(params.id);
  if (!position || !['open','active'].includes(String(position.status).toLowerCase())) notFound();
  const userApps = await applicationsRepository.getByUserId(user.id);
  const submitted = userApps.find(a => String(a.positionId) === String(position.id) && a.status !== 'draft');
  if (submitted) {
    redirect(`/applications/${encodeURIComponent(submitted.trackingId)}`);
  }
  const draft = userApps.find(a => String(a.positionId) === String(position.id) && a.status === 'draft') || null;
  return <ApplyWizard position={position} user={user} initialDraft={draft} />;
}
