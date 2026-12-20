'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText, Save, UploadCloud, UserRound } from 'lucide-react';

const input =
  'w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-2.5 text-sm text-[var(--text-main)] outline-none focus:border-[var(--primary)]';

const PERSONAL_FIELDS = [
  ['name', 'Full name', true],
  ['email', 'Email address', true],
  ['phone', 'Phone number', true],
  ['city', 'City / Location', true],
  ['linkedin', 'LinkedIn URL', false],
  ['github', 'GitHub / Portfolio URL', false],
];

const EDUCATION_FIELDS = [
  ['degree', 'Degree / Program', true],
  ['university', 'University / Institute', true],
  ['year', 'Graduation year', true],
  ['cgpa', 'CGPA / Percentage', false],
];

export default function ProfileClient() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    linkedin: '',
    github: '',
    education: { degree: '', university: '', year: '', cgpa: '' },
    skills: [],
    defaultCvId: '',
    defaultCvName: '',
  });
  const [skillsText, setSkillsText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cvBusy, setCvBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const cvInputRef = useRef(null);

  useEffect(() => {
    fetch('/api/applicant/profile', { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        const profile = d.profile || {};
        setForm((v) => ({
          ...v,
          ...profile,
          education: { ...v.education, ...(profile.education || {}) },
          skills: Array.isArray(profile.skills) ? profile.skills : [],
        }));
        setSkillsText(Array.isArray(profile.skills) ? profile.skills.join(', ') : '');
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const change = (key, value) => setForm((v) => ({ ...v, [key]: value }));
  const changeEdu = (key, value) =>
    setForm((v) => ({ ...v, education: { ...v.education, [key]: value } }));

  async function save(e) {
    e.preventDefault();
    setError('');
    setMessage('');

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    // Every necessary field must be filled before the profile can be saved.
    const missing = [];
    if (!form.name?.trim()) missing.push('Full name');
    if (!form.email?.trim()) missing.push('Email address');
    if (!form.phone?.trim()) missing.push('Phone number');
    if (!form.city?.trim()) missing.push('City / Location');
    if (!form.education?.degree?.trim()) missing.push('Degree / Program');
    if (!form.education?.university?.trim()) missing.push('University / Institute');
    if (!form.education?.year?.trim()) missing.push('Graduation year');
    if (!skills.length) missing.push('Skills (at least one)');
    if (!form.defaultCvId) missing.push('CV / Resume');
    if (missing.length) {
      setError(`Please fill in all required fields before saving: ${missing.join(', ')}.`);
      return;
    }

    setSaving(true);
    try {
      const r = await fetch('/api/applicant/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, skills }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setForm((v) => ({ ...v, skills }));
      setMessage('Your profile has been saved. It is used to pre-fill your internship applications.');
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadCv(file) {
    if (!file) return;
    setCvBusy(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const up = await fetch('/api/applications/upload', { method: 'POST', body: fd });
      let ud = {};
      try {
        ud = await up.json();
      } catch {
        throw new Error('This file could not be accepted. Please upload a valid CV/Resume in PDF (.pdf) or Word (.docx) format.');
      }
      if (!up.ok) throw new Error(ud.error || 'Could not upload this file.');
      const saveRes = await fetch('/api/applicant/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultCvId: ud.cvId, defaultCvName: ud.cvName }),
      });
      const sd = await saveRes.json();
      if (!saveRes.ok) throw new Error(sd.error || 'Could not attach the CV to your profile.');
      setForm((v) => ({ ...v, defaultCvId: ud.cvId, defaultCvName: ud.cvName }));
      setMessage('CV saved to your profile. It will be attached to your applications automatically.');

      // Pre-fill the profile from the CV so nothing already written in it has to be typed again.
      try {
        const exRes = await fetch('/api/applications/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cvId: ud.cvId }),
        });
        if (exRes.ok) {
          const ex = (await exRes.json()).extracted || {};
          const edu = ex.education || {};
          setForm((v) => ({
            ...v,
            name: v.name || ex.name || '',
            email: v.email || ex.email || '',
            phone: v.phone || ex.phone || '',
            city: v.city || ex.location || '',
            linkedin: v.linkedin || ex.linkedin || '',
            github: v.github || ex.github || '',
            education: {
              ...v.education,
              degree: v.education.degree || edu.degree || '',
              university: v.education.university || edu.university || '',
              year: v.education.year || edu.graduationYear || '',
              cgpa: v.education.cgpa || edu.cgpa || '',
            },
            skills: [...new Set([...(v.skills || []), ...(ex.skills || [])])],
          }));
          const exSkills = Array.isArray(ex.skills) ? ex.skills : [];
          if (exSkills.length) setSkillsText((t) => (t.trim() ? t : exSkills.join(', ')));
          setMessage('CV saved and your details were filled from it. Review them and press Save profile.');
        }
      } catch {
        /* best-effort: the CV is saved even if extraction fails */
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setCvBusy(false);
      if (cvInputRef.current) cvInputRef.current.value = '';
    }
  }

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading your profile…</p>;

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">Applicant workspace</p>
        <h1 className="mt-1 text-2xl font-bold">My Profile</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Fill in your details once — every internship application is pre-filled from this profile.
        </p>
      </header>

      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-semibold">
          <UserRound size={18} /> Personal information
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {PERSONAL_FIELDS.map(([key, label, required]) => (
            <label key={key} className="space-y-1.5 text-xs font-medium text-[var(--text-muted)]">
              {label}
              {required && <span className="text-rose-500"> *</span>}
              <input
                className={input}
                value={form[key] || ''}
                onChange={(e) => change(key, e.target.value)}
                required={required}
                type={key === 'email' ? 'email' : 'text'}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6">
        <h2 className="mb-4 font-semibold">Education</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {EDUCATION_FIELDS.map(([key, label, required]) => (
            <label key={key} className="space-y-1.5 text-xs font-medium text-[var(--text-muted)]">
              {label}
              {required && <span className="text-rose-500"> *</span>}
              <input
                className={input}
                value={form.education?.[key] || ''}
                onChange={(e) => changeEdu(key, e.target.value)}
                required={required}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6">
        <h2 className="mb-1 font-semibold">Skills <span className="text-rose-500">*</span></h2>
        <p className="mb-4 text-xs text-[var(--text-muted)]">
          Separate each skill with a comma, e.g. Python, SQL, React
        </p>
        <input
          className={input}
          value={skillsText}
          onChange={(e) => setSkillsText(e.target.value)}
          placeholder="Python, SQL, React, Figma…"
        />
        {form.skills?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {form.skills.map((s) => (
              <span
                key={s}
                className="rounded-full border border-[var(--surface-border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-main)]"
              >
                {s}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-5 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 font-semibold">
          <FileText size={18} /> CV / Resume <span className="text-rose-500">*</span>
        </h2>
        {form.defaultCvId ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--success-border)] bg-[var(--success-subtle)] p-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--text-main)]">
                {form.defaultCvName || 'Saved CV'}
              </p>
              <p className="text-xs text-[var(--success-fg)]">Attached to your profile</p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`/api/applications/cv/${form.defaultCvId}?format=html`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--surface-muted)]"
              >
                View CV
              </a>
              <button
                type="button"
                disabled={cvBusy}
                onClick={() => cvInputRef.current?.click()}
                className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              >
                {cvBusy ? 'Uploading…' : 'Replace CV'}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={cvBusy}
            onClick={() => cvInputRef.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-[var(--primary)]/50 bg-[var(--primary-subtle)] p-7 text-center disabled:opacity-50"
          >
            <UploadCloud size={26} className="text-[var(--primary)]" />
            <span className="text-sm font-semibold">
              {cvBusy ? 'Uploading…' : 'Upload your CV'}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              PDF or DOCX, up to 4 MB
            </span>
          </button>
        )}
        <input
          ref={cvInputRef}
          type="file"
          accept=".pdf,.docx"
          className="sr-only"
          onChange={(e) => uploadCv(e.target.files?.[0])}
          disabled={cvBusy}
        />
      </section>

      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-600">{message}</p>}

      <button
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        <Save size={16} />
        {saving ? 'Saving…' : 'Save profile'}
      </button>
    </form>
  );
}
