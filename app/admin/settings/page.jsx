import AdminShell from '@/components/layout/AdminShell';
import HRSettingsClient from '@/components/admin/HRSettingsClient';
import { getCurrentUser } from '@/lib/auth/guards';
export const dynamic = 'force-dynamic';
export default async function HRSettingsPage() {
  const user = await getCurrentUser();
  return <AdminShell user={user}><HRSettingsClient /></AdminShell>;
}
