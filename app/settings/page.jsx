import { redirect } from 'next/navigation';
import ApplicantShell from '@/components/layout/ApplicantShell';
import SettingsClient from '@/components/applicant/SettingsClient';
import { getCurrentUser } from '@/lib/auth/guards';
export const dynamic='force-dynamic';
export default async function ApplicantSettingsPage(){const user=await getCurrentUser();if(!user||user.role!=='applicant')redirect('/login?expired=1&redirect=%2Fsettings');return <ApplicantShell user={user}><SettingsClient/></ApplicantShell>;}
