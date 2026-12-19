import {notFound} from 'next/navigation';
import Link from 'next/link';
import { CircleArrowLeft } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import CriteriaEditor from '@/components/admin/CriteriaEditor';
import {getCurrentUser} from '@/lib/auth/guards';
import {positionsRepository,criteriaRepository} from '@/lib/repositories';
export const dynamic='force-dynamic';
export default async function PositionCriteriaPage({params}){ params = await params;const [user,position]=await Promise.all([getCurrentUser(),positionsRepository.getById(params.positionId)]);if(!position)notFound();const criteria=await criteriaRepository.getByPositionId(position.id);return <AdminShell user={user}><div className="mb-5"><Link href="/admin/criteria" className="group inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"><CircleArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5"/><span>All positions</span></Link></div><CriteriaEditor position={position} initialCriteria={criteria}/></AdminShell>}
