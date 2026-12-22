'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PublicNav from '@/components/layout/PublicNav';
import Stepper from '@/components/ui/Stepper';
import Modal from '@/components/ui/Modal';
import Badge from '@/components/ui/Badge';
import {
  CircleArrowLeft,
  CircleArrowRight,
  CheckCircle2,
  UploadCloud,
  FileText,
  Trash2,
  LoaderCircle,
  Save,
  ShieldCheck,
  Briefcase,
  MapPin,
  Clock,
  Sparkles,
  Lightbulb,
  Check,
  AlertCircle
} from 'lucide-react';

const empty = (user) => ({
  personal: {
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    location: user?.city || '',
    linkedin: user?.linkedin || '',
    github: user?.github || ''
  },
  education: {
    degree: user?.education?.degree || '',
    university: user?.education?.university || '',
    graduationYear: user?.education?.year || '',
    cgpa: user?.education?.cgpa || '',
    cgpaType: 'CGPA',
    coursework: ''
  },
  experience: [],
  projects: [],
  certifications: [],
  skills: Array.isArray(user?.skills) ? user.skills : [],
  coverNote: '',
  cvId: user?.defaultCvId || '',
  cvName: user?.defaultCvName || '',
  cvSize: 0,
  noExperience: false
});

const fields = {
  personal: [
    ['name', 'Full Name *', 'text', 'Enter your full name'],
    ['email', 'Email Address *', 'email', 'Enter your email address'],
    ['phone', 'Phone Number *', 'tel', 'Enter your phone number'],
    ['location', 'City / Location *', 'text', 'Enter your city and country'],
    ['linkedin', 'LinkedIn Profile URL', 'url', 'Enter your LinkedIn profile URL'],
    ['github', 'GitHub or Portfolio URL', 'url', 'Enter your GitHub or portfolio URL']
  ],
  education: [
    ['degree', 'Degree / Program *', 'text', 'Enter your degree or program name'],
    ['university', 'University / Institute *', 'text', 'Enter your university or institute name'],
    ['graduationYear', 'Expected Graduation Year *', 'number', 'Enter expected graduation year'],
    ['cgpa', 'CGPA or Percentage', 'number', 'Enter your CGPA or percentage'],
    ['coursework', 'Relevant Coursework', 'text', 'Enter your relevant coursework']
  ]
};

const inputClass =
  'w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] px-3.5 py-2.5 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] outline-none transition-all focus:border-[var(--primary)] focus:ring-2 focus:ring-blue-500/15';

export default function ApplyWizard({ position, user, initialDraft }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState(() => ({
    ...empty(user),
    ...(initialDraft || {}),
    personal: { ...empty(user).personal, ...(initialDraft?.personal || {}) },
    education: { ...empty(user).education, ...(initialDraft?.education || {}) }
  }));
  const [applicationId, setApplicationId] = useState(initialDraft?.id || '');
  const [trackingId, setTrackingId] = useState(initialDraft?.trackingId || '');
  const [busy, setBusy] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [skill, setSkill] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Sub-forms for dynamic collections
  const [experience, setExperience] = useState({
    organization: '',
    role: '',
    duration: '',
    description: ''
  });
  const [experienceEditIndex, setExperienceEditIndex] = useState(-1);
  const [project, setProject] = useState({ name: '', description: '', link: '' });
  const [projectEditIndex, setProjectEditIndex] = useState(-1);
  const [cert, setCert] = useState('');

  const stepLabels = [
    { id: 1, label: 'Personal Details' },
    { id: 2, label: 'Education' },
    { id: 3, label: 'Experience' },
    { id: 4, label: 'Skills' },
    { id: 5, label: 'Review & Submit' }
  ];

  const suggestions = position.requiredSkills || [];

  // Browser draft persistence (localStorage)
  const [draftChecked, setDraftChecked] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`cvscreen-draft-${position.id}`);
      if (saved && !initialDraft) {
        const parsed = JSON.parse(saved);
        setData((v) => ({
          ...v,
          ...parsed,
          personal: { ...v.personal, ...parsed.personal },
          education: { ...v.education, ...parsed.education }
        }));
      }
    } catch {}
    setDraftChecked(true);
  }, [position.id, initialDraft]);

  useEffect(() => {
    try {
      localStorage.setItem(`cvscreen-draft-${position.id}`, JSON.stringify(data));
    } catch {}
  }, [data, position.id]);

  const autoExtractedCvRef = useRef('');

  function mergeExtracted(extracted) {
    setData((current) => {
      const fill = (existing, incoming) => existing || incoming || '';
      const education = extracted.education || {};
      return {
        ...current,
        personal: {
          ...current.personal,
          name: fill(current.personal.name, extracted.name),
          email: fill(current.personal.email, extracted.email),
          phone: fill(current.personal.phone, extracted.phone),
          location: fill(current.personal.location, extracted.location),
          linkedin: fill(current.personal.linkedin, extracted.linkedin),
          github: fill(current.personal.github, extracted.github),
        },
        education: {
          ...current.education,
          degree: fill(current.education.degree, education.degree),
          university: fill(current.education.university, education.university),
          graduationYear: fill(current.education.graduationYear, education.graduationYear),
          cgpa: fill(current.education.cgpa, education.cgpa),
          cgpaType: education.cgpaType || current.education.cgpaType,
          coursework: fill(current.education.coursework, education.coursework),
        },
        skills: [...new Set([...(current.skills || []), ...(extracted.skills || [])])],
        experience: current.experience.length ? current.experience : (extracted.experience || []),
        projects: current.projects.length ? current.projects : (extracted.projects || []),
        certifications: [...new Set([...(current.certifications || []), ...(extracted.certifications || [])])],
        coverNote: current.coverNote || extracted.summary || '',
      };
    });
  }

  async function extractCvDetails(cvId, { jumpToReview = false } = {}) {
  
    // Connect the frontend with the backend through an API.
    const extractionResponse = await fetch('/api/applications/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cvId })
    });

    
    let extractionResult = {};
    try {
      extractionResult = await extractionResponse.json();
    } catch {
      throw new Error('CV was uploaded, but text could not be read. Please upload a text-based PDF (.pdf) or Word (.docx) CV.');
    }
    if (!extractionResponse.ok) throw new Error(extractionResult.error || 'CV information could not be extracted.');
    const extracted = extractionResult.extracted || {};
    mergeExtracted(extracted);
    setNotice(extractionResult.message || 'CV information extracted. Please review every field.');
    if (jumpToReview) {
      const skillCount = new Set([...(data.skills || []), ...(extracted.skills || [])]).size;
      const edu = extracted.education || {};
      const hasEducation = Boolean(
        (data.education.degree || edu.degree) &&
        (data.education.university || edu.university) &&
        (data.education.graduationYear || edu.graduationYear)
      );
      // Land on the first step that still needs the applicant's input instead of skipping ahead blindly.
      setStep(skillCount === 0 ? 3 : hasEducation ? 4 : 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  // If the applicant already has a CV on their profile, read it once per browser and
  // pre-fill the whole form (only empty fields are filled, nothing typed is overwritten).
  useEffect(() => {
    if (!draftChecked) return;
    const cvId = data.cvId;
    if (!cvId) return;
    if (autoExtractedCvRef.current === cvId) return;
    try {
      if (localStorage.getItem(`cvscreen-cv-extract-v3-${cvId}`)) return;
    } catch {
      /* ignore storage errors */
    }
    autoExtractedCvRef.current = cvId;
    const wasEmpty =
      (data.skills || []).length === 0 &&
      (data.experience || []).length === 0 &&
      (data.projects || []).length === 0;
    setBusy(true);
    setNotice('Reading your CV and filling the application for you...');
    extractCvDetails(cvId, { jumpToReview: wasEmpty })
      .then(() => {
        try {
          localStorage.setItem(`cvscreen-cv-extract-v3-${cvId}`, '1');
        } catch {
          /* ignore storage errors */
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.cvId, draftChecked]);

  const update = (section, key, value) =>
    setData((v) => ({ ...v, [section]: { ...v[section], [key]: value } }));

  async function saveDraft(silent = false) {
    if (busy) return false;
    setBusy(true);
    setError('');
    if (!silent) setNotice('');
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          positionId: position.id,
          applicationId: applicationId || undefined,
          data,
          action: 'draft'
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Could not save draft');
      setApplicationId(result.application.id);
      setTrackingId(result.application.trackingId);
      if (!silent) setNotice('Draft saved securely to your account.');
      return true;
    } catch (e) {
      if (!silent) setError(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function discardApplication() {
    setDiscarding(true);
    setError('');
    try {
      if (applicationId) {
        const res = await fetch(`/api/applications?applicationId=${encodeURIComponent(applicationId)}`, {
          method: 'DELETE'
        });
        if (!res.ok) {
          const result = await res.json().catch(() => ({}));
          throw new Error(result.error || 'Could not discard the draft application.');
        }
      }
      try {
        localStorage.removeItem(`cvscreen-draft-${position.id}`);
      } catch {}
      setDiscardOpen(false);
      router.push(`/positions/${position.id}`);
      router.refresh();
    } catch (e) {
      setError(e.message);
      setDiscardOpen(false);
    } finally {
      setDiscarding(false);
    }
  }

  async function upload(file) {
    if (!file) return;
    setError('');
    setNotice('');
    const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
    const isImage =
      String(file.type || '').toLowerCase().startsWith('image/') ||
      ['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'heif', 'svg', 'tif', 'tiff'].includes(ext);
    if (isImage) {
      setError('Photos and image files are not accepted. Please upload your CV as a PDF (.pdf) or Word (.docx) document.');
      return;
    }
    if (!['pdf', 'docx'].includes(ext)) {
      setError('Unsupported file format. Please upload your CV as a PDF (.pdf) or Word (.docx) document.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('This file is too large. Please upload a PDF (.pdf) or Word (.docx) CV smaller than 4 MB.');
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/applications/upload', { method: 'POST', body: fd });
      if (res.status === 413) {
        throw new Error('This file is too large to upload. Please upload a PDF (.pdf) or Word (.docx) CV smaller than 4 MB.');
      }
      let result = {};
      try {
        result = await res.json();
      } catch {
        throw new Error('This file could not be accepted. Please upload a valid CV/Resume in PDF (.pdf) or Word (.docx) format (max 4 MB).');
      }
      if (!res.ok) throw new Error(result.error || 'Could not upload this file. Please upload a valid CV in PDF (.pdf) or Word (.docx) format.');
      setData((v) => ({
        ...v,
        cvId: result.cvId,
        cvName: result.cvName,
        cvSize: file.size
      }));
      autoExtractedCvRef.current = result.cvId;
      setNotice('CV uploaded. Extracting information from your CV...');
      await extractCvDetails(result.cvId, { jumpToReview: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function validate() {
    if (step === 0) {
      const p = data.personal;
      if (!p.name.trim() || !p.email.trim() || !p.phone.trim() || !p.location.trim() || !data.cvId) {
        setError('Complete all required personal details and upload your CV.');
        return false;
      }
      if (!/^\S+@\S+\.\S+$/.test(p.email)) {
        setError('Enter a valid email address.');
        return false;
      }
    }
    if (step === 1) {
      const e = data.education;
      if (!e.degree.trim() || !e.university.trim() || !e.graduationYear) {
        setError('Degree, university, and graduation year are required.');
        return false;
      }
      if (
        e.cgpa &&
        (Number(e.cgpa) < 0 || Number(e.cgpa) > (e.cgpaType === 'CGPA' ? 4 : 100))
      ) {
        setError(
          e.cgpaType === 'CGPA'
            ? 'CGPA must be between 0.0 and 4.0.'
            : 'Percentage must be between 0 and 100.'
        );
        return false;
      }
    }
    if (step === 3 && data.skills.length === 0) {
      setError('Add at least one technical or professional skill to continue.');
      return false;
    }
    setError('');
    return true;
  }

  // Used on final submit: checks every required section no matter which step is open,
  // and sends the applicant to the first step that still needs attention.
  function validateSubmission() {
    const p = data.personal;
    const e = data.education;
    if (!p.name.trim() || !p.email.trim() || !p.phone.trim() || !p.location.trim() || !data.cvId) {
      setStep(0);
      setError('Complete all required personal details and upload your CV.');
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(p.email)) {
      setStep(0);
      setError('Enter a valid email address.');
      return false;
    }
    if (!e.degree.trim() || !e.university.trim() || !e.graduationYear) {
      setStep(1);
      setError('Degree, university, and graduation year are required.');
      return false;
    }
    if (data.skills.length === 0) {
      setStep(3);
      setError('Add at least one technical or professional skill to continue.');
      return false;
    }
    return true;
  }

  async function next() {
    if (!validate()) return;
    const ok = await saveDraft(true);
    if (ok) {
      setNotice('Progress saved.');
      setStep((s) => Math.min(4, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function submit() {
    if (!validate()) return;
    if (!validateSubmission()) return;
    if (!confirmed) {
      setError('Please confirm that your information is accurate.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          positionId: position.id,
          applicationId: applicationId || undefined,
          data,
          action: 'submit',
          confirmed
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Submission failed');
      localStorage.removeItem(`cvscreen-draft-${position.id}`);
      router.push(
        `/applications/confirmation?trackingId=${encodeURIComponent(
          result.application.trackingId
        )}&position=${encodeURIComponent(position.title)}`
      );
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function addSkill(value = skill) {
    const s = value.trim();
    if (s && !data.skills.some((x) => x.toLowerCase() === s.toLowerCase())) {
      setData((v) => ({ ...v, skills: [...v.skills, s] }));
    }
    setSkill('');
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)] transition-colors">
      <PublicNav user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href={`/positions/${position.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
          >
            <CircleArrowLeft className="w-4 h-4" />
            <span>Back to position details</span>
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => saveDraft()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-xs font-semibold hover:bg-[var(--surface-muted)] transition-colors disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>Save Draft</span>
            </button>
            <button
              type="button"
              onClick={() => setDiscardOpen(true)}
              disabled={busy || discarding}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Discard</span>
            </button>
            {trackingId && (
              <span className="text-[11px] font-mono font-medium px-2.5 py-1 rounded-lg bg-[var(--surface-muted)] text-[var(--text-muted)]">
                Ref: {trackingId}
              </span>
            )}
          </div>
        </div>

        {/* Stepper Card */}
        <div className="bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] p-4 sm:p-6 shadow-soft">
          <Stepper
            steps={stepLabels}
            currentStep={step + 1}
            onStepClick={(num) => {
              const targetIdx = num - 1;
              if (targetIdx < step) {
                setError('');
                setStep(targetIdx);
              } else if (targetIdx === step + 1 && validate()) {
                next();
              }
            }}
          />
        </div>

        {/* Two-Column Grid (Main Application Form + Position Sidebar) */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Form (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] p-4 sm:p-8 shadow-soft">
              {/* Step Header */}
              <div className="mb-6 pb-4 border-b border-[var(--surface-border)]">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                  Step {step + 1} of 5
                </span>
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-[var(--text-main)] mt-1">
                  {stepLabels[step].label}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {[
                    'Tell us how to contact you and attach your latest CV (PDF or DOCX).',
                    'Share your academic background and expected graduation.',
                    'Add your work history, projects, and certifications (or mark no experience).',
                    'Add your core technical skills and tools that match this position.',
                    'Review all sections before submitting your application.'
                  ][step]}
                </p>
              </div>

              {/* Feedback Alerts */}
              {error && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50 dark:bg-rose-950/20 text-xs text-rose-700 dark:text-rose-400 font-medium"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                  <span>{error}</span>
                </div>
              )}
              {notice && (
                <div className="mb-6 flex items-start gap-2.5 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-950/20 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  <Check className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Step 1: Personal Details */}
              {step === 0 && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.personal.map(([key, label, type, ph]) => (
                      <label key={key} className="block text-xs font-semibold text-[var(--text-main)]">
                        {label}
                        <input
                          type={type}
                          required={label.includes('*')}
                          value={data.personal[key] || ''}
                          onChange={(e) => update('personal', key, e.target.value)}
                          placeholder={ph}
                          className={`${inputClass} mt-1.5`}
                        />
                      </label>
                    ))}
                  </div>

                  {/* CV Upload Dropzone */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[var(--text-main)]">
                      Upload Your CV * <span className="font-normal text-[var(--text-muted)]">(PDF or DOCX, max 4 MB)</span>
                    </label>
                    {data.cvId ? (
                      <div className="flex items-center justify-between gap-2 p-3.5 sm:p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-10 h-10 shrink-0 rounded-lg bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[var(--text-main)] truncate">
                              {data.cvName}
                            </div>
                            <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1 mt-0.5">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Verified & attached</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setData((v) => ({ ...v, cvId: '', cvName: '', cvSize: 0 }))}
                          className="p-2 text-rose-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          title="Remove file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragging(false);
                          upload(e.dataTransfer.files?.[0]);
                        }}
                        className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl transition-colors cursor-pointer text-center ${
                          isDragging
                            ? 'border-[var(--primary)] bg-blue-50/40 dark:bg-blue-950/20'
                            : 'border-[var(--surface-border)] hover:border-[var(--primary)] bg-[var(--surface-muted)]/40'
                        }`}
                      >
                        <input
                          type="file"
                          accept=".pdf,.docx"
                          id="cv-upload-input"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            upload(f);
                          }}
                        />
                        <label htmlFor="cv-upload-input" className="cursor-pointer flex flex-col items-center">
                          <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[var(--primary)] flex items-center justify-center mb-2">
                            <UploadCloud className="w-6 h-6" />
                          </div>
                          <span className="text-xs font-bold text-[var(--text-main)]">
                            Drag & drop your resume, or <span className="text-[var(--primary)] underline">browse files</span>
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] mt-1">
                            Supports PDF and DOCX up to 4 MB
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Step 2: Education */}
              {step === 1 && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {fields.education.slice(0, 3).map(([key, label, type, ph]) => (
                      <label key={key} className="block text-xs font-semibold text-[var(--text-main)]">
                        {label}
                        <input
                          type={type}
                          required
                          value={data.education[key] || ''}
                          onChange={(e) => update('education', key, e.target.value)}
                          placeholder={ph}
                          className={`${inputClass} mt-1.5`}
                        />
                      </label>
                    ))}

                    {/* CGPA / Percentage Toggle */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[var(--text-main)]">Score Type</span>
                        <div className="flex items-center gap-2 text-xs">
                          {['CGPA', 'Percentage'].map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => update('education', 'cgpaType', t)}
                              className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
                                data.education.cgpaType === t
                                  ? 'bg-[var(--primary)] text-white'
                                  : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        step={data.education.cgpaType === 'CGPA' ? '0.01' : '1'}
                        min="0"
                        max={data.education.cgpaType === 'CGPA' ? '4.00' : '100'}
                        value={data.education.cgpa || ''}
                        onChange={(e) => update('education', 'cgpa', e.target.value)}
                        placeholder={data.education.cgpaType === 'CGPA' ? 'Enter your CGPA' : 'Enter your percentage'}
                        className={inputClass}
                      />
                    </div>

                    <label className="sm:col-span-2 block text-xs font-semibold text-[var(--text-main)]">
                      Relevant Coursework <span className="font-normal text-[var(--text-muted)]">(optional)</span>
                      <input
                        type="text"
                        value={data.education.coursework || ''}
                        onChange={(e) => update('education', 'coursework', e.target.value)}
                        maxLength={1000}
                        placeholder="Enter your relevant coursework separated by commas"
                        className={`${inputClass} mt-1.5`}
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Step 3: Experience & Projects */}
              {step === 2 && (
                <div className="space-y-8">
                  {/* Work Experience */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[var(--text-main)]">Work Experience</h3>
                      <label className="flex items-center gap-2 text-xs cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-main)]">
                        <input
                          type="checkbox"
                          checked={data.noExperience}
                          onChange={(e) =>
                            setData((v) => ({
                              ...v,
                              noExperience: e.target.checked,
                              experience: e.target.checked ? [] : v.experience
                            }))
                          }
                          className="rounded text-[var(--primary)] focus:ring-[var(--primary)]"
                        />
                        <span>I have no work experience yet</span>
                      </label>
                    </div>

                    {!data.noExperience && (
                      <div className="p-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)]/30 space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            placeholder="Organization / Company"
                            value={experience.organization}
                            onChange={(e) => setExperience((v) => ({ ...v, organization: e.target.value }))}
                            className={inputClass}
                          />
                          <input
                            placeholder="Role / Title"
                            value={experience.role}
                            onChange={(e) => setExperience((v) => ({ ...v, role: e.target.value }))}
                            className={inputClass}
                          />
                          <input
                            placeholder="Enter duration (start to end)"
                            value={experience.duration}
                            onChange={(e) => setExperience((v) => ({ ...v, duration: e.target.value }))}
                            className={inputClass}
                          />
                          <input
                            placeholder="Brief description of key contributions"
                            value={experience.description}
                            onChange={(e) => setExperience((v) => ({ ...v, description: e.target.value }))}
                            className={inputClass}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (experience.organization.trim() && experience.role.trim()) {
                              if (experienceEditIndex >= 0) {
                                setData((v) => ({
                                  ...v,
                                  experience: v.experience.map((x, j) => (j === experienceEditIndex ? experience : x))
                                }));
                                setExperienceEditIndex(-1);
                              } else {
                                setData((v) => ({ ...v, experience: [...v.experience, experience] }));
                              }
                              setExperience({ organization: '', role: '', duration: '', description: '' });
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-semibold hover:opacity-90"
                        >
                          {experienceEditIndex >= 0 ? 'Save Experience Entry' : '+ Add Experience Entry'}
                        </button>
                      </div>
                    )}

                    {data.experience.map((x, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-bold text-[var(--text-main)]">{x.role || 'Experience'}</span>
                            {x.organization && <> at <span className="font-semibold text-[var(--primary)]">{x.organization}</span></>}
                            {x.duration && <span className="text-[var(--text-muted)] ml-2">({x.duration})</span>}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setExperience({
                                  organization: x.organization || '',
                                  role: x.role || '',
                                  duration: x.duration || '',
                                  description: x.description || ''
                                });
                                setExperienceEditIndex(i);
                              }}
                              className="text-[var(--primary)] hover:underline text-[11px] font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setData((v) => ({ ...v, experience: v.experience.filter((_, j) => j !== i) }));
                                if (experienceEditIndex === i) {
                                  setExperienceEditIndex(-1);
                                  setExperience({ organization: '', role: '', duration: '', description: '' });
                                }
                              }}
                              className="text-rose-500 hover:text-rose-600 text-[11px] font-semibold"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        {x.description && (
                          <p className="whitespace-pre-line text-[11px] leading-5 text-[var(--text-muted)]">{x.description}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Projects */}
                  <div className="space-y-4 pt-4 border-t border-[var(--surface-border)]">
                    <h3 className="text-sm font-bold text-[var(--text-main)]">Notable Projects</h3>
                    <div className="p-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)]/30 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          placeholder="Project Name *"
                          value={project.name}
                          onChange={(e) => setProject((v) => ({ ...v, name: e.target.value }))}
                          className={inputClass}
                        />
                        <input
                          placeholder="Project URL (GitHub / Live demo)"
                          value={project.link}
                          onChange={(e) => setProject((v) => ({ ...v, link: e.target.value }))}
                          className={inputClass}
                        />
                        <textarea
                          placeholder="What technologies did you use and what problem did it solve?"
                          rows={2}
                          value={project.description}
                          onChange={(e) => setProject((v) => ({ ...v, description: e.target.value }))}
                          className={`${inputClass} sm:col-span-2`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (project.name.trim()) {
                            if (projectEditIndex >= 0) {
                              setData((v) => ({
                                ...v,
                                projects: v.projects.map((x, j) => (j === projectEditIndex ? project : x))
                              }));
                              setProjectEditIndex(-1);
                            } else {
                              setData((v) => ({ ...v, projects: [...v.projects, project] }));
                            }
                            setProject({ name: '', description: '', link: '' });
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] text-xs font-semibold hover:bg-[var(--surface-muted)]"
                      >
                        {projectEditIndex >= 0 ? 'Save Project' : '+ Add Project'}
                      </button>
                    </div>

                    {data.projects.map((p, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-xs space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-bold text-[var(--text-main)]">{p.name}</span>
                            {p.link && (
                              <a
                                href={p.link}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--primary)] ml-2 text-[11px] truncate inline-block align-bottom max-w-xs hover:underline"
                              >
                                {p.link}
                              </a>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setProject({ name: p.name || '', description: p.description || '', link: p.link || '' });
                                setProjectEditIndex(i);
                              }}
                              className="text-[var(--primary)] hover:underline text-[11px] font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setData((v) => ({ ...v, projects: v.projects.filter((_, j) => j !== i) }));
                                if (projectEditIndex === i) {
                                  setProjectEditIndex(-1);
                                  setProject({ name: '', description: '', link: '' });
                                }
                              }}
                              className="text-rose-500 hover:text-rose-600 text-[11px] font-semibold"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        {p.description && (
                          <p className="whitespace-pre-line text-[11px] leading-5 text-[var(--text-muted)]">{p.description}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Certifications */}
                  <div className="space-y-4 pt-4 border-t border-[var(--surface-border)]">
                    <h3 className="text-sm font-bold text-[var(--text-main)]">Certifications & Licenses</h3>
                    <div className="flex gap-2">
                      <input
                        placeholder="Enter certification or license name"
                        value={cert}
                        onChange={(e) => setCert(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (cert.trim()) {
                              setData((v) => ({ ...v, certifications: [...v.certifications, cert.trim()] }));
                              setCert('');
                            }
                          }
                        }}
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (cert.trim()) {
                            setData((v) => ({ ...v, certifications: [...v.certifications, cert.trim()] }));
                            setCert('');
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shrink-0"
                      >
                        Add
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {data.certifications.map((c, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface-muted)] border border-[var(--surface-border)] text-xs text-[var(--text-main)]"
                        >
                          <span>{c}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setData((v) => ({
                                ...v,
                                certifications: v.certifications.filter((_, j) => j !== i)
                              }))
                            }
                            className="text-[var(--text-muted)] hover:text-rose-500"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Skills */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-main)]">
                      Add Your Skills * <span className="font-normal text-[var(--text-muted)]">(Type skill and press Enter)</span>
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={skill}
                        onChange={(e) => setSkill(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkill();
                          }
                        }}
                        placeholder="Enter a skill and press Enter"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => addSkill()}
                        className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shrink-0 shadow-sm"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Added Skills Chips */}
                  <div>
                    <h4 className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                      Your Skills ({data.skills.length})
                    </h4>
                    {data.skills.length === 0 ? (
                      <p className="text-xs text-[var(--text-subtle)] italic">
                        No skills added yet. Add at least one skill or pick from suggestions below.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {data.skills.map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[var(--primary)] border border-blue-200 dark:border-blue-800 text-xs font-semibold"
                          >
                            <span>{s}</span>
                            <button
                              type="button"
                              onClick={() => setData((v) => ({ ...v, skills: v.skills.filter((x) => x !== s) }))}
                              className="text-blue-400 hover:text-blue-600"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Suggested Skills */}
                  {suggestions.length > 0 && (
                    <div className="pt-4 border-t border-[var(--surface-border)]">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-main)] mb-3">
                        <Sparkles className="w-3.5 h-3.5 text-[var(--accent-purple)]" />
                        <span>Suggested for {position.title}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {suggestions.map((s) => {
                          const isAlreadyAdded = data.skills.some(
                            (x) => x.toLowerCase() === String(s).toLowerCase()
                          );
                          return (
                            <button
                              key={s}
                              type="button"
                              disabled={isAlreadyAdded}
                              onClick={() => addSkill(String(s))}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                isAlreadyAdded
                                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 opacity-60'
                                  : 'border-[var(--surface-border)] hover:border-[var(--primary)] bg-[var(--surface-muted)]/50 text-[var(--text-main)]'
                              }`}
                            >
                              {isAlreadyAdded ? `✓ ${s}` : `+ ${s}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 5: Review & Submit */}
              {step === 4 && (
                <div className="space-y-6">
                  {/* Summary Sections with Quick Jump Links */}
                  <div className="space-y-4">
                    <ReviewCard
                      title="1. Personal Information"
                      onEdit={() => setStep(0)}
                      items={[
                        ['Full Name', data.personal.name],
                        ['Email', data.personal.email],
                        ['Phone', data.personal.phone],
                        ['Location', data.personal.location],
                        ['Resume File', data.cvName || 'Not uploaded'],
                        ['Professional Summary', data.coverNote || 'None']
                      ]}
                    />

                    <ReviewCard
                      title="2. Academic Background"
                      onEdit={() => setStep(1)}
                      items={[
                        ['Degree', data.education.degree],
                        ['University', data.education.university],
                        ['Graduation Year', data.education.graduationYear],
                        [
                          data.education.cgpaType,
                          data.education.cgpa ? `${data.education.cgpa} (${data.education.cgpaType})` : 'Not provided'
                        ],
                        ['Coursework', data.education.coursework || 'Not provided']
                      ]}
                    />

                    <ReviewCard
                      title="3. Experience & Projects"
                      onEdit={() => setStep(2)}
                      items={[
                        [
                          'Experience',
                          data.noExperience
                            ? 'No experience yet'
                            : data.experience.map((x) => `${x.role} at ${x.organization}`).join('; ') || 'None'
                        ],
                        ['Projects', data.projects.map((x) => x.name).join(', ') || 'None'],
                        ['Certifications', data.certifications.join(', ') || 'None']
                      ]}
                    />

                    <ReviewCard
                      title="4. Technical & Key Skills"
                      onEdit={() => setStep(3)}
                      items={[['Skills Added', data.skills.join(', ') || 'None']]}
                    />
                  </div>

                  {/* Confirmation Checkbox */}
                  <div className="p-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)]/30">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => setConfirmed(e.target.checked)}
                        className="mt-0.5 rounded text-[var(--primary)] focus:ring-[var(--primary)]"
                      />
                      <span className="text-xs text-[var(--text-main)] leading-relaxed">
                        I confirm that the information submitted in this application is accurate and complete to the
                        best of my knowledge. I understand that false statements may disqualify my candidacy.
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Wizard Nav Buttons */}
              <div className="mt-8 pt-6 border-t border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={step === 0 || busy}
                  onClick={() => {
                    setError('');
                    setStep((s) => s - 1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--surface-muted)] transition-colors disabled:opacity-40"
                >
                  <CircleArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                  <span>Previous</span>
                </button>

                {step < 4 ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={next}
                    className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold shadow-md shadow-blue-500/20 hover:opacity-95 transition-opacity disabled:opacity-50"
                  >
                    {busy && <LoaderCircle className="w-3.5 h-3.5 animate-spin" />}
                    <span>Save & Continue</span>
                    <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={submit}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 transition-colors disabled:opacity-50"
                  >
                    {busy ? (
                      <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Submit Application</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Position Summary, Why Us & Tips (Matches Mockup 6) */}
          <div className="space-y-6">
            {/* Position Overview Card */}
            <div className="bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] p-6 shadow-soft space-y-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
                Applying For
              </span>
              <h3 className="text-lg font-bold font-heading text-[var(--text-main)]">
                {position.title}
              </h3>

              <div className="space-y-2.5 text-xs text-[var(--text-muted)] pt-1">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>{position.department}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>
                    {position.location} · {position.workMode}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[var(--text-subtle)]" />
                  <span>{position.duration}</span>
                </div>
                {position.stipend && (
                  <div className="text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                    {position.stipend}
                  </div>
                )}
              </div>

              {position.requiredSkills?.length > 0 && (
                <div className="pt-3 border-t border-[var(--surface-border)]">
                  <span className="text-[11px] font-semibold text-[var(--text-muted)] block mb-2">
                    Key Requirements
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {position.requiredSkills.slice(0, 5).map((s) => (
                      <Badge key={s} variant="outline" size="sm">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Why Work With Us */}
            <div className="bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] p-6 shadow-soft space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-main)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent-purple)]" />
                <span>Why Join SectionSoft?</span>
              </h4>
              <ul className="space-y-2.5 text-xs text-[var(--text-muted)]">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Direct mentorship from SectionSoft Web, Flutter, Unity/Unreal, and 3D team leads in Islamabad.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Hands-on production experience across international client projects and CEGA initiatives.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Clear growth pathway toward full-time engineering, design, and game development roles.</span>
                </li>
              </ul>
            </div>

            {/* Application Tip */}
            <div className="bg-blue-50/60 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-900/40 p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--primary)]">
                <Lightbulb className="w-4 h-4" />
                <span>Application Tip</span>
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Ensure your CV clearly highlights your technical projects, skills, and coursework so our recruitment team can review your profile accurately.
              </p>
            </div>

            {/* Privacy & Human In Loop */}
            <div className="p-4 rounded-xl bg-[var(--surface-muted)]/40 border border-[var(--surface-border)] flex items-start gap-2.5 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              <span>
                Your privacy is protected. CV files are securely stored on private storage and are only accessible by
                authorized recruiters.
              </span>
            </div>
          </div>
        </div>
      </main>

      <Modal
        isOpen={discardOpen}
        onClose={() => !discarding && setDiscardOpen(false)}
        title="Discard this application?"
        description="The saved draft and everything entered so far will be deleted. This cannot be undone."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDiscardOpen(false)}
              disabled={discarding}
              className="px-4 py-2 rounded-xl border border-[var(--surface-border)] text-xs font-semibold text-[var(--text-main)] hover:bg-[var(--surface-muted)] disabled:opacity-50"
            >
              Keep application
            </button>
            <button
              type="button"
              onClick={discardApplication}
              disabled={discarding}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
            >
              {discarding && <LoaderCircle className="w-3.5 h-3.5 animate-spin" />}
              Discard application
            </button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-main)] leading-6">
          If you cannot complete the application now, discarding removes your draft so this position starts fresh
          next time. Your uploaded CV stays on your profile.
        </p>
      </Modal>
    </div>
  );
}

function ReviewCard({ title, items = [], onEdit }) {
  return (
    <div className="p-4 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)]">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--surface-border)]">
        <h4 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider">{title}</h4>
        <button
          type="button"
          onClick={onEdit}
          className="text-xs font-semibold text-[var(--primary)] hover:underline"
        >
          Edit
        </button>
      </div>
      <dl className="grid gap-2 sm:grid-cols-2 text-xs">
        {items.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[var(--text-muted)] text-[11px]">{k}</dt>
            <dd className="font-medium text-[var(--text-main)] mt-0.5 break-words">
              {v || <span className="text-[var(--text-subtle)] italic">Not provided</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
