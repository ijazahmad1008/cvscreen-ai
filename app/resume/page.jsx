import { redirect } from 'next/navigation';
import ApplicantShell from '@/components/layout/ApplicantShell';
import ResumeClient from '@/components/applicant/ResumeClient';
import { getCurrentUser } from '@/lib/auth/guards';
export const dynamic='force-dynamic';
export default async function ResumePage(){const user=await getCurrentUser();if(!user||user.role!=='applicant')redirect('/login?expired=1&redirect=%2Fresume');return <ApplicantShell user={user}><ResumeClient/></ApplicantShell>;}
