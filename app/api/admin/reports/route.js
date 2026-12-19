import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, positionsRepository, screeningsRepository, interviewsRepository, statusEventsRepository } from '@/lib/repositories';
import { getPktDateKey, formatPktDateTime } from '@/lib/utils/timezone';
export const dynamic = 'force-dynamic';
const csv = value => { const raw=String(value ?? ''); const safe='=+@-\t\r'.includes(raw[0]) ? `'${raw}` : raw; return `\"${safe.replace(/\"/g,'\"\"')}\"`; };
export async function GET(req) {
 const user=await getCurrentUser();
 if(!user||!['admin','hr'].includes(user.role)) return NextResponse.json({error:'HR access required.'},{status:401});
 const {searchParams}=new URL(req.url);
 const from=searchParams.get('from'); const to=searchParams.get('to');
 const [apps0,positions,screens,interviews,events]=await Promise.all([applicationsRepository.getAll(),positionsRepository.getAll(),screeningsRepository.getAll(),interviewsRepository.getAll(),statusEventsRepository.getAll()]);
 const apps=apps0.filter(a=>a.status!=='draft').filter(a=>{const d=getPktDateKey(a.submittedAt||a.createdAt);return (!from||d>=from)&&(!to||d<=to);});
 const rows=[['Tracking ID','Candidate','Email','Phone','Position','Status','AI Score','University','Degree','CGPA','Skills','Applied At (PKT)','Source','Interview Count']];
 for(const a of apps){const s=screens.filter(x=>String(x.applicationId)===String(a.id)).sort((x,y)=>new Date(y.createdAt||y.screenedAt||0)-new Date(x.createdAt||x.screenedAt||0))[0];rows.push([a.trackingId,a.personal?.name,a.personal?.email,a.personal?.phone,positions.find(p=>String(p.id)===String(a.positionId))?.title,a.status,s?.finalScore??s?.score??a.screeningScore,a.education?.university,a.education?.degree,a.education?.cgpa,(a.skills||[]).join('; '),formatPktDateTime(a.submittedAt||a.createdAt, ''),a.source,interviews.filter(i=>String(i.applicationId)===String(a.id)).length]);}
 const content=rows.map(r=>r.map(csv).join(',')).join('\r\n');
 return new NextResponse(content,{headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':`attachment; filename="sectionsoft-hr-report-${getPktDateKey(new Date())}.csv"`,'Cache-Control':'no-store'}});
}
