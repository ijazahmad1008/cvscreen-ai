import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/guards';
import { applicationsRepository, positionsRepository } from '@/lib/repositories';
import { cleanText } from '@/lib/security/sanitize';
export const dynamic='force-dynamic';
const clean=(v, max=500)=>cleanText(String(v??''), max);
export async function POST(req){
 const user=await getCurrentUser();
 if(!user||!['admin','hr'].includes(user.role))return NextResponse.json({error:'HR access required.'},{status:401});
 const body=await req.json().catch(()=>({}));const rows=Array.isArray(body.rows)?body.rows:[];
 if(!rows.length)return NextResponse.json({error:'Upload a CSV containing candidate rows.'},{status:400});
 if(rows.length>500)return NextResponse.json({error:'A single import is limited to 500 rows.'},{status:400});
 const positions=await positionsRepository.getAll();const apps=await applicationsRepository.getAll();
 const known=new Set(apps.map(a=>clean(a.personal?.email).toLowerCase()).filter(Boolean));
 const result={created:0,skipped:0,errors:[]};
 for(let i=0;i<rows.length;i++){
  const r=rows[i]||{};const name=clean(r.name||r.full_name||r.candidate_name, 100);const email=clean(r.email, 254).toLowerCase();const positionId=clean(r.positionId||r.position_id, 100);
  const skills=clean(r.skills, 2000).split(/[;|]/).map(x=>clean(x, 80)).filter(Boolean).slice(0,100);
  if(!name||!email||!email.includes('@')){result.skipped++;result.errors.push({row:i+2,message:'Name and a valid email are required.'});continue;}
  if(known.has(email)){result.skipped++;result.errors.push({row:i+2,message:`${email} already exists; duplicate skipped.`});continue;}
  if(positionId&&!positions.some(p=>String(p.id)===positionId)){result.skipped++;result.errors.push({row:i+2,message:'Position ID does not match an existing position.'});continue;}
  const app=await applicationsRepository.create({userId:null,positionId:positionId||null,source:'hr_bulk_import',personal:{name,email,phone:clean(r.phone,40),city:clean(r.city,100),linkedin:clean(r.linkedin,300),github:clean(r.github,300)},education:{degree:clean(r.degree,120),university:clean(r.university,160),year:clean(r.graduationYear||r.year,8),cgpa:clean(r.cgpa,20)},experience:clean(r.experience)?[{role:clean(r.experience,300),organization:clean(r.company,160),duration:'',type:'Imported'}]:[],skills,coverNote:clean(r.coverNote||r.cover_note,500),status:'submitted',flags:{needsManualReview:true,priority:false}});
  known.add(email);result.created++;
 }
 return NextResponse.json(result,{status:200});
}
