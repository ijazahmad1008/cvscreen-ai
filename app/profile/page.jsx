import { redirect } from 'next/navigation';
import ApplicantShell from '@/components/layout/ApplicantShell';
import ProfileClient from '@/components/applicant/ProfileClient';
import { getCurrentUser } from '@/lib/auth/guards';
export const dynamic='force-dynamic';
export default async function ProfilePage(){const user=await getCurrentUser();if(!user||user.role!=='applicant')redirect('/login?expired=1&redirect=%2Fprofile');return <ApplicantShell user={user}><ProfileClient/></ApplicantShell>;}
