'use client';
import { useEffect, useState } from 'react';
import { Save, UserRound } from 'lucide-react';

const input = 'w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2.5 text-sm text-[var(--text-main)] outline-none focus:border-[var(--primary)]';
export default function ProfileClient() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', city:'', linkedin:'', github:'', education:{degree:'',university:'',year:'',cgpa:''} });
  const [loading,setLoading]=useState(true), [saving,setSaving]=useState(false), [message,setMessage]=useState(''), [error,setError]=useState('');
  useEffect(()=>{ fetch('/api/applicant/profile',{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setForm(v=>({...v,...d.profile,education:{...v.education,...d.profile.education}}));}).catch(e=>setError(e.message)).finally(()=>setLoading(false)); },[]);
  const change=(key,value)=>setForm(v=>({...v,[key]:value}));
  const changeEdu=(key,value)=>setForm(v=>({...v,education:{...v.education,[key]:value}}));
  async function save(e){e.preventDefault();setSaving(true);setError('');setMessage('');try{const r=await fetch('/api/applicant/profile',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});const d=await r.json();if(!r.ok)throw new Error(d.error);setMessage('Your profile has been saved.');}catch(e){setError(e.message);}finally{setSaving(false);}}
  if(loading)return <p className="text-sm text-[var(--text-muted)]">Loading your profile…</p>;
  return <form onSubmit={save} className="mx-auto max-w-4xl space-y-6"><header><p className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">Applicant workspace</p><h1 className="mt-1 text-2xl font-bold">My Profile</h1><p className="mt-1 text-sm text-[var(--text-muted)]">Keep your contact and education details up to date.</p></header>
    <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6"><h2 className="mb-4 flex items-center gap-2 font-semibold"><UserRound size={18}/> Personal information</h2><div className="grid gap-4 sm:grid-cols-2">{[['name','Full name'],['email','Email address'],['phone','Phone number'],['city','City / Location'],['linkedin','LinkedIn URL'],['github','GitHub / Portfolio URL']].map(([key,label])=><label key={key} className="space-y-1.5 text-xs font-medium text-[var(--text-muted)]">{label}<input className={input} value={form[key]||''} onChange={e=>change(key,e.target.value)} required={['name','email'].includes(key)} type={key==='email'?'email':'text'}/></label>)}</div></section>
    <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6"><h2 className="mb-4 font-semibold">Education</h2><div className="grid gap-4 sm:grid-cols-2">{[['degree','Degree / Program'],['university','University / Institute'],['year','Graduation year'],['cgpa','CGPA / Percentage']].map(([key,label])=><label key={key} className="space-y-1.5 text-xs font-medium text-[var(--text-muted)]">{label}<input className={input} value={form.education?.[key]||''} onChange={e=>changeEdu(key,e.target.value)}/></label>)}</div></section>
    {error&&<p role="alert" className="text-sm text-rose-600">{error}</p>}{message&&<p role="status" className="text-sm text-emerald-600">{message}</p>}<button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{saving?'Saving…':'Save profile'}</button>
  </form>;
}
