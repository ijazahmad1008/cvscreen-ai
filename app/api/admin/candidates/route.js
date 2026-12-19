import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, positionsRepository, screeningsRepository } from '@/lib/repositories';
export const dynamic = 'force-dynamic';
async function admin(){ const u=await getCurrentUser(); return u && ['admin','hr'].includes(u.role) ? u : null; }
export async function GET(){
 const user=await admin(); if(!user) return NextResponse.json({error:'Authentication or HR access required.'},{status:401});
 const [apps,positions,screens]=await Promise.all([applicationsRepository.getAll(),positionsRepository.getAll(),screeningsRepository.getAll()]);
 return NextResponse.json({candidates:apps.filter(a=>a.status!=='draft').map(a=>({...a,position:positions.find(p=>String(p.id)===String(a.positionId))||null,screening:screens.filter(s=>String(s.applicationId)===String(a.id)).sort((x,y)=>new Date(y.createdAt||y.screenedAt)-new Date(x.createdAt||x.screenedAt))[0]||null})),positions});
}
