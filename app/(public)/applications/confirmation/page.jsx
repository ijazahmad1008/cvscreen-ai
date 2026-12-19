'use client';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import PublicNav from '@/components/layout/PublicNav';
import { CheckCircle2, Copy, Check, ClipboardCheck, ArrowRight } from 'lucide-react';

function Content() {
  const q = useSearchParams();
  const trackingId = q.get('trackingId') || '';
  const position = q.get('position') || 'your internship';
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!trackingId) return;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(trackingId);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = trackingId;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, trackingId.length);
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-main)]">
      <PublicNav />
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="rounded-3xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-7 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={34} />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[.18em] text-emerald-600">Application submitted</p>
          <h1 className="mt-2 text-3xl font-bold">You’re all set!</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
            Your application for <strong>{position}</strong> has been received. Keep your tracking ID safe so you can check updates later.
          </p>
          <div className="mt-7 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-5">
            <p className="text-xs text-[var(--text-muted)]">Your tracking ID</p>
            <p className="mt-2 break-all text-2xl font-extrabold tracking-wide select-all">{trackingId}</p>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)] transition-colors"
            >
              {copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}
              {copied ? 'Copied!' : 'Copy tracking ID'}
            </button>
          </div>
          <div className="mt-7 text-left">
            <h2 className="font-semibold">What happens next?</h2>
            <ul className="mt-3 space-y-3 text-sm text-[var(--text-muted)]">
              <li className="flex gap-2">
                <ClipboardCheck size={17} className="shrink-0 text-emerald-600" />
                Your application is now in the review queue.
              </li>
              <li className="flex gap-2">
                <ClipboardCheck size={17} className="shrink-0 text-emerald-600" />
                HR will review your profile and CV.
              </li>
              <li className="flex gap-2">
                <ClipboardCheck size={17} className="shrink-0 text-emerald-600" />
                Check your application page for status updates.
              </li>
            </ul>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href={`/applications/${encodeURIComponent(trackingId)}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white"
            >
              Track application <ArrowRight size={16} />
            </Link>
            <Link
              href="/applications"
              className="rounded-xl border border-[var(--surface-border)] px-5 py-3 text-sm font-semibold"
            >
              My applications
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Loading confirmation…</div>}>
      <Content />
    </Suspense>
  );
}
