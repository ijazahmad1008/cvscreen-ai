'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Trash2,
  Mail,
  Send,
  ExternalLink,
  Clock,
  CheckCircle2,
  Calendar,
  Settings,
  Video,
  MapPin,
  User,
  MessageSquare,
} from 'lucide-react';
import AvatarInitials from '@/components/ui/AvatarInitials';
import {
  PageHeader,
  SurfaceCard,
  ToastBanner,
  EmptyPanel,
  ConfirmDialog,
  HR_INPUT_CLASS,
  HR_TEXTAREA_CLASS,
  HR_BTN_PRIMARY,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';
import { formatDateTime } from '@/lib/constants/recruitmentStatus';

export default function InterviewCoordinator({ candidates = [] }) {
  const [items, setItems] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [form, setForm] = useState({
    applicationId: '',
    date: '',
    time: '10:00',
    mode: 'Google Meet',
    meetingLink: '',
    location: '',
    deadline: '',
    notes: '',
    sendEmail: true,
  });
  const [msg, setMsg] = useState('');
  const [msgTone, setMsgTone] = useState('info');
  const [lastMailto, setLastMailto] = useState('');
  const [sendingId, setSendingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    const r = await fetch('/api/admin/interviews', { cache: 'no-store' });
    if (r.ok) {
      const data = await r.json();
      setItems(data.interviews || []);
      setEmailLogs(data.emailLogs || []);
      setSmtpConfigured(Boolean(data.smtpConfigured));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    setLastMailto('');
    setSubmitting(true);
    try {
      const r = await fetch('/api/admin/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await r.json();
      setMsgTone(r.ok ? 'success' : 'error');
      setMsg(
        r.ok
          ? d.message || 'Interview scheduled and published to the applicant portal.'
          : d.error || 'Could not schedule interview.'
      );
      if (d.mailtoUrl) setLastMailto(d.mailtoUrl);
      if (r.ok) {
        setForm({
          ...form,
          date: '',
          time: '10:00',
          meetingLink: '',
          location: '',
          deadline: '',
          notes: '',
        });
        load();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function triggerEmail(interview) {
    setSendingId(interview.id);
    setMsg('');
    setLastMailto('');
    try {
      const r = await fetch('/api/admin/interviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send_email', interviewId: interview.id }),
      });
      const d = await r.json();
      setMsgTone(r.ok ? 'success' : 'error');
      setMsg(r.ok ? d.message || 'Email invitation triggered.' : d.error || 'Could not trigger email.');
      if (d.mailtoUrl) setLastMailto(d.mailtoUrl);
      if (r.ok) load();
    } finally {
      setSendingId(null);
    }
  }

  async function confirmDeleteInterview() {
    if (!deleteTarget) return;
    setDeleting(true);
    setMsg('');
    try {
      const r = await fetch(`/api/admin/interviews?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      const d = await r.json();
      setMsgTone(r.ok ? 'success' : 'error');
      setMsg(r.ok ? 'Scheduled interview removed.' : d.error || 'Could not remove interview.');
      if (r.ok) load();
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Interviews' }]}
        title="Interview Coordinator"
        description="Schedule candidate interviews, publish meeting links and confirmation deadlines to the applicant portal, and dispatch email invitations."
        actions={
          <Link href="/admin/settings" className={HR_BTN_SECONDARY}>
            <Settings className="w-4 h-4" />
            <span>{smtpConfigured ? 'SMTP Email Active' : 'Configure SMTP'}</span>
          </Link>
        }
      />

      {/* Subtle Accessible SMTP Delivery Notice */}
      {!smtpConfigured ? (
        <ToastBanner
          tone="warning"
          message="Portal-only delivery active: scheduled interviews always appear immediately in the applicant portal. Configure SMTP in Settings to enable automatic email dispatch."
          action={
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-1 rounded-md border border-current/25 px-2.5 py-1 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10"
            >
              Open Settings
            </Link>
          }
        />
      ) : (
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--success-border)] bg-[var(--success-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--success-fg)]">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>SMTP automated email delivery is configured and active.</span>
        </div>
      )}

      {msg && (
        <ToastBanner
          tone={msgTone}
          message={msg}
          onDismiss={() => setMsg('')}
          action={
            lastMailto && (
              <a
                href={lastMailto}
                className="inline-flex items-center gap-1 rounded-md bg-[var(--primary)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open in Mail App</span>
              </a>
            )
          }
        />
      )}

      {/* Structured Multi-Section Scheduling Form */}
      <form onSubmit={submit}>
        <SurfaceCard className="divide-y divide-[var(--surface-border)] overflow-hidden">
          {/* Section 1: Candidate & Schedule */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
              <User className="w-4 h-4 text-[var(--primary-text)]" />
              <span>1. Candidate &amp; Interview Schedule</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="space-y-1.5 md:col-span-2">
                <span className="block text-xs font-semibold text-[var(--text-main)]">
                  Candidate <span className="text-[var(--danger)]">*</span>
                </span>
                <select
                  required
                  value={form.applicationId}
                  onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
                  className={HR_INPUT_CLASS}
                >
                  <option value="">Select a candidate...</option>
                  {candidates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.personal?.name || 'Unnamed'} · {a.personal?.email || 'No email'}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[var(--text-main)]">
                  Interview Date <span className="text-[var(--danger)]">*</span>
                </span>
                <input
                  required
                  type="date"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className={HR_INPUT_CLASS}
                />
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[var(--text-main)]">
                  Time (PKT / Local) <span className="text-[var(--danger)]">*</span>
                </span>
                <input
                  required
                  type="time"
                  value={form.time}
                  onChange={(e) => setForm({ ...form, time: e.target.value })}
                  className={HR_INPUT_CLASS}
                />
              </label>
            </div>
          </div>

          {/* Section 2: Mode, Location/Link & Confirmation Deadline */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
              <Video className="w-4 h-4 text-[var(--primary-text)]" />
              <span>2. Interview Mode, Access &amp; Deadline</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[var(--text-main)]">
                  Interview Mode <span className="text-[var(--danger)]">*</span>
                </span>
                <select
                  value={form.mode}
                  onChange={(e) => setForm({ ...form, mode: e.target.value })}
                  className={HR_INPUT_CLASS}
                >
                  {['Google Meet', 'Zoom', 'On-site'].map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>

              {form.mode === 'On-site' ? (
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Office Location / Room <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Bahria Town Phase 4, Islamabad"
                    className={HR_INPUT_CLASS}
                  />
                </label>
              ) : (
                <label className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--text-main)]">
                    Meeting Link <span className="text-[var(--danger)]">*</span>
                  </span>
                  <input
                    required
                    type="url"
                    value={form.meetingLink}
                    onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    className={HR_INPUT_CLASS}
                  />
                </label>
              )}

              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-[var(--text-main)]">
                  Confirmation Deadline
                </span>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  className={HR_INPUT_CLASS}
                />
              </label>
            </div>
          </div>

          {/* Section 3: Invitation Message & Delivery */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
              <MessageSquare className="w-4 h-4 text-[var(--primary-text)]" />
              <span>3. Invitation Message &amp; Instructions</span>
            </div>
            <label className="block space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--text-main)]">
                Message for Applicant
              </span>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Include preparation tips, portfolio items to bring, or panel details..."
                className={HR_TEXTAREA_CLASS}
              />
            </label>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <label className="inline-flex items-start gap-2.5 text-xs font-medium text-[var(--text-main)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.sendEmail}
                  onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-[var(--surface-border)] accent-[var(--primary)]"
                />
                <span>
                  Send immediate invitation notification (portal alert + email with schedule, link, and deadline)
                </span>
              </label>

              <button type="submit" disabled={submitting} className={`${HR_BTN_PRIMARY} h-10 px-5 shrink-0`}>
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Scheduling...' : 'Schedule & Send Invite'}</span>
              </button>
            </div>
          </div>
        </SurfaceCard>
      </form>

      {/* Scheduled Interviews List */}
      <SurfaceCard className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-[var(--surface-border)]">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
              Scheduled Interviews ({items.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Manage active slots or re-trigger email invitations anytime
            </p>
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyPanel
            icon={Calendar}
            title="No interviews scheduled yet"
            description="Use the form above to book an interview slot and notify a candidate."
          />
        ) : (
          <div className="divide-y divide-[var(--surface-border)]">
            {items.map((i) => (
              <div
                key={i.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--surface-muted)]/30 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <AvatarInitials name={i.candidate?.personal?.name || 'Candidate'} size="sm" />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--text-main)]">
                        {i.candidate?.personal?.name || 'Candidate'}
                      </span>
                      <span className="rounded-md border border-[var(--primary-border)] bg-[var(--primary-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--primary-text)]">
                        {i.mode}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">{i.candidate?.personal?.email}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-main)] pt-0.5">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        {i.date} · {i.time}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[var(--text-muted)] break-all">
                        {i.mode === 'On-site' ? (
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Video className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {i.location || i.meetingLink || 'No link supplied'}
                      </span>
                      {i.deadline && (
                        <span className="inline-flex items-center gap-1 font-semibold text-[var(--warning-fg)]">
                          <Clock className="w-3.5 h-3.5" />
                          Deadline: {i.deadline}
                        </span>
                      )}
                    </div>
                    {i.notes && <p className="text-xs text-[var(--text-muted)] pt-0.5">{i.notes}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={sendingId === i.id}
                    onClick={() => triggerEmail(i)}
                    className={`${HR_BTN_PRIMARY} h-8 px-3 text-xs`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{sendingId === i.id ? 'Sending...' : 'Trigger Email'}</span>
                  </button>
                  {i.mailtoUrl && (
                    <a
                      href={i.mailtoUrl}
                      className={`${HR_BTN_SECONDARY} h-8 px-2.5 text-xs`}
                      title="Open pre-filled invitation in your email client"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Mail App</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(i)}
                    aria-label={`Remove interview for ${i.candidate?.personal?.name || 'candidate'}`}
                    className="inline-flex items-center gap-1 h-8 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-subtle)] px-2.5 text-xs font-semibold text-[var(--danger-fg)] hover:opacity-90 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Email & Notification Delivery Logs */}
      <SurfaceCard className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
              Delivery Audit Log ({emailLogs.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Recorded interview email and portal delivery statuses
            </p>
          </div>
        </div>

        {emailLogs.length === 0 ? (
          <EmptyPanel
            icon={Mail}
            title="No delivery logs recorded yet"
            description="Email and portal invitation deliveries will be audited here automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs responsive-data-table">
              <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Delivery Status</th>
                  <th className="px-4 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--surface-border)]">
                {emailLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[var(--surface-muted)]/30">
                    <td data-label="Recipient" className="px-4 py-3 font-medium text-[var(--text-main)]">
                      {log.to || 'N/A'}
                    </td>
                    <td data-label="Subject" className="px-4 py-3 text-[var(--text-muted)]">
                      {log.subject || 'Interview Invitation'}
                    </td>
                    <td data-label="Deadline" className="px-4 py-3 text-[var(--text-muted)]">
                      {log.deadline || 'None'}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          log.status === 'sent'
                            ? 'border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)]'
                            : log.status === 'failed'
                            ? 'border-[var(--danger-border)] bg-[var(--danger-subtle)] text-[var(--danger-fg)]'
                            : 'border-[var(--info-border)] bg-[var(--info-subtle)] text-[var(--info-fg)]'
                        }`}
                      >
                        {log.status === 'sent'
                          ? 'Email Sent'
                          : log.status === 'failed'
                          ? 'SMTP Failed'
                          : 'Portal Delivered'}
                      </span>
                    </td>
                    <td data-label="Timestamp" className="px-4 py-3 text-[var(--text-muted)] whitespace-nowrap">
                      {formatDateTime(log.sentAt || log.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove scheduled interview?"
        description={`Delete the interview scheduled for ${deleteTarget?.candidate?.personal?.name || 'this candidate'} on ${deleteTarget?.date || ''}?`}
        confirmLabel="Remove Interview"
        variant="danger"
        busy={deleting}
        onConfirm={confirmDeleteInterview}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
