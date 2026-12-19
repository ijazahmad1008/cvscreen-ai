'use client';
import { useEffect, useState } from 'react';
import { FileText, UploadCloud, ExternalLink } from 'lucide-react';
export default function ResumeClient(){
 const [cv,setCv]=useState({id:'',name:''}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 useEffect(()=>{fetch('/api/applicant/profile',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.profile)setCv({id:d.profile.defaultCvId||'',name:d.profile.defaultCvName||''});}).catch(()=>{});},[]);
 async function upload(e){
  const file=e.target.files?.[0];
  e.target.value='';
  if(!file)return;
  setError('');
  setMessage('');
  const ext=file.name.includes('.')?file.name.split('.').pop().toLowerCase():'';
  const isImage=String(file.type||'').toLowerCase().startsWith('image/')||['jpg','jpeg','png','webp','gif','bmp','heic','heif','svg','tif','tiff'].includes(ext);
  if(isImage){setError('Photos and image files are not accepted. Please upload your CV as a PDF (.pdf) or Word (.docx) document.');return;}
  if(!['pdf','docx'].includes(ext)){setError('Unsupported file format. Please upload your CV as a PDF (.pdf) or Word (.docx) document.');return;}
  if(file.size>4*1024*1024){setError('This file is too large. Please upload a PDF (.pdf) or Word (.docx) CV smaller than 4 MB.');return;}
  setBusy(true);
  try{
   const fd=new FormData();fd.append('file',file);
   const up=await fetch('/api/applications/upload',{method:'POST',body:fd});
   if(up.status===413)throw new Error('This file is too large to upload. Please upload a PDF (.pdf) or Word (.docx) CV smaller than 4 MB.');
   let ud={};
   try{ud=await up.json();}catch{throw new Error('This file could not be accepted. Please upload a valid CV/Resume in PDF (.pdf) or Word (.docx) format (max 4 MB).');}
   if(!up.ok)throw new Error(ud.error||'Could not upload this file. Please upload a valid CV in PDF (.pdf) or Word (.docx) format.');
   const save=await fetch('/api/applicant/profile',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:undefined,email:undefined,defaultCvId:ud.cvId,defaultCvName:ud.cvName})});
   const sd=await save.json();
   if(!save.ok)throw new Error(sd.error||'Could not attach CV to profile');
   setCv({id:ud.cvId,name:ud.cvName});
   setMessage('Resume uploaded and saved to your profile.');
  }catch(err){setError(err.message);}finally{setBusy(false);}
 }
 return <div className="mx-auto max-w-4xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">Applicant workspace</p><h1 className="mt-1 text-2xl font-bold">Resume / CV</h1><p className="mt-1 text-sm text-[var(--text-muted)]">Upload and manage the resume associated with your applicant profile.</p></header>
 <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-blue-500/10 p-3 text-[var(--primary)]"><FileText size={24}/></span><div><h2 className="font-semibold">Your current resume</h2><p className="text-xs text-[var(--text-muted)]">PDF or DOCX · Maximum 4 MB</p></div></div>
 {cv.id?<div className="mt-5 flex flex-col gap-3 rounded-xl border border-[var(--surface-border)] p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="truncate text-sm font-semibold">{cv.name||'Uploaded resume'}</p><p className="mt-1 text-xs text-[var(--text-muted)]">Saved to your profile</p></div><a className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--primary)]" href={`/api/applications/cv/${cv.id}?inline=1`} target="_blank" rel="noreferrer">View CV <ExternalLink size={14}/></a></div>:<p className="mt-5 rounded-xl border border-dashed border-[var(--surface-border)] p-6 text-center text-sm text-[var(--text-muted)]">No resume uploaded yet.</p>}
 <label className="mt-5 flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--primary)]/50 bg-[var(--primary)]/5 p-7 text-center"><UploadCloud size={25} className="text-[var(--primary)]"/><span className="text-sm font-semibold">{busy?'Uploading…':cv.id?'Replace resume':'Upload your resume'}</span><span className="text-xs text-[var(--text-muted)]">Choose a PDF or DOCX file</span><input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" onChange={upload} disabled={busy}/></label>
 {error&&<p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}{message&&<p role="status" className="mt-3 text-sm text-emerald-600">{message}</p>}</section></div>;
}
