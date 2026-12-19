import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import BulkIntakeClient from '@/components/admin/BulkIntakeClient';
export default async function BulkIntakePage(){const user=await getCurrentUser();return <AdminShell user={user}><BulkIntakeClient/></AdminShell>;}
