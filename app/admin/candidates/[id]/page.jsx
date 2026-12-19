import AdminShell from '@/components/layout/AdminShell';import {getCurrentUser} from '@/lib/auth/guards';import CandidateDossier from '@/components/admin/CandidateDossier';
export const dynamic='force-dynamic';
export default async function Page({params}){ params = await params;const user=await getCurrentUser();return <AdminShell user={user}><CandidateDossier id={params.id}/></AdminShell>}
