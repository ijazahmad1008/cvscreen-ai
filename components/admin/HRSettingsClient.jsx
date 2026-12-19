'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Bell,
  Mail,
  Users,
  Megaphone,
  Palette,
  ShieldCheck,
  UserPlus,
  Trash2,
  Calendar,
  Plus,
  Save,
  Sun,
  Moon,
  Monitor,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import AvatarInitials from '@/components/ui/AvatarInitials';
import { formatPktDate } from '@/lib/utils/timezone';
import {
  PageHeader,
  SurfaceCard,
  ToastBanner,
  ConfirmDialog,
  DataSkeleton,
  HR_INPUT_CLASS,
  HR_TEXTAREA_CLASS,
  HR_BTN_PRIMARY,
} from '@/components/admin/AdminUI';

const SETTINGS_TABS = [
  { id: 'profile', label: 'Account Profile', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'smtp', label: 'Email & SMTP', icon: Mail },
  { id: 'crew', label: 'HR Crew Management', icon: Users },
  { id: 'portal', label: 'Public Portal Control', icon: Megaphone },
  { id: 'appearance', label: 'Appearance & Security', icon: Palette },
];

export default function HRSettingsClient() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('profile');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('HR');
  const [notifications, setNotifications] = useState({ inApp: true, email: true });
  const [themePref, setThemePref] = useState('system');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // SMTP Email settings state (stored password is NEVER returned by backend)
  const [smtp, setSmtp] = useState({
    configured: false,
    host: '',
    port: 587,
    secure: false,
    user: '',
    pass: '',
    from: '',
  });
  const [smtpSaving, setSmtpSaving] = useState(false);

  // HR Crew state
  const [crew, setCrew] = useState([]);
  const [newCrew, setNewCrew] = useState({ name: '', email: '', password: '' });
  const [crewBusy, setCrewBusy] = useState(false);

  // Public Portal Announcements & Upcoming Activities state
  const [announcements, setAnnouncements] = useState([]);
  const [activities, setActivities] = useState([]);
  const [newAnn, setNewAnn] = useState({ title: '', date: '', tag: 'Priority', detail: '' });
  const [newAct, setNewAct] = useState({ title: '', date: '', time: '', mode: '' });
  const [portalSaving, setPortalSaving] = useState(false);

  // Confirmation modal state
  const [confirmState, setConfirmState] = useState(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('cvscreen-theme');
      setThemePref(stored === 'dark' || stored === 'light' ? stored : 'system');
    } catch {
      setThemePref('system');
    }
  }, []);

  function applyTheme(next) {
    setThemePref(next);
    try {
      if (next === 'system') {
        localStorage.removeItem('cvscreen-theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) document.documentElement.setAttribute('data-theme', 'dark');
        else document.documentElement.removeAttribute('data-theme');
      } else {
        localStorage.setItem('cvscreen-theme', next);
        if (next === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
        else document.documentElement.removeAttribute('data-theme');
      }
      setNotice(`Theme updated to ${next} mode.`);
    } catch {
      /* ignore storage errors */
    }
  }

  async function loadAll() {
    try {
      const [sRes, cRes, pRes] = await Promise.all([
        fetch('/api/admin/settings', { cache: 'no-store' }),
        fetch('/api/admin/crew', { cache: 'no-store' }),
        fetch('/api/admin/portal', { cache: 'no-store' }),
      ]);
      const [sData, cData, pData] = await Promise.all([sRes.json(), cRes.json(), pRes.json()]);
      if (!sRes.ok) throw new Error(sData.error || 'Could not load settings.');
      setName(sData.settings.name || '');
      setEmail(sData.settings.email || '');
      setRole(String(sData.settings.role || 'HR').toUpperCase());
      setNotifications(sData.settings.notifications || { inApp: true, email: true });
      if (sData.settings.smtp) {
        setSmtp((old) => ({ ...old, ...sData.settings.smtp, pass: '' }));
      }
      if (cRes.ok) setCrew(cData.crew || []);
      if (pRes.ok && pData.portal) {
        setAnnouncements(pData.portal.announcements || []);
        setActivities(pData.portal.upcomingActivities || []);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveProfileOrNotif(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, notifications }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not save settings.');
      setName(d.settings.name);
      setNotice('Account and notification settings saved successfully.');
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function saveSmtp(event) {
    event.preventDefault();
    setSmtpSaving(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smtp }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not save SMTP settings.');
      setSmtp((old) => ({ ...old, ...d.smtp, pass: '' }));
      setNotice(
        d.smtp.configured
          ? 'SMTP email delivery configured. Interview invitations will now also be dispatched via email.'
          : 'SMTP configuration updated.'
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setSmtpSaving(false);
    }
  }

  async function addCrewMember(event) {
    event.preventDefault();
    setCrewBusy(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/crew', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCrew),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not add HR crew member.');
      setCrew((old) => [...old, d.member]);
      setNewCrew({ name: '', email: '', password: '' });
      setNotice(`Added ${d.member.name} to the SectionSoft HR team.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setCrewBusy(false);
    }
  }

  async function removeCrewMember(member) {
    setError('');
    setNotice('');
    try {
      const r = await fetch(`/api/admin/crew?id=${encodeURIComponent(member.id)}`, { method: 'DELETE' });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not remove HR crew member.');
      setCrew((old) => old.filter((m) => m.id !== member.id));
      setNotice(`Removed ${member.name} from HR portal access.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setConfirmState(null);
    }
  }

  async function persistPortal(nextAnnouncements, nextActivities) {
    setPortalSaving(true);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/admin/portal', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          announcements: nextAnnouncements,
          upcomingActivities: nextActivities,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Could not update public portal content.');
      setAnnouncements(d.portal.announcements || []);
      setActivities(d.portal.upcomingActivities || []);
      setNotice('Public portal announcements and upcoming activities saved.');
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setPortalSaving(false);
      setConfirmState(null);
    }
  }

  function addAnnouncement(e) {
    e.preventDefault();
    if (!newAnn.title.trim()) return;
    const next = [
      {
        id: `ann_${Date.now()}`,
        title: newAnn.title.trim(),
        date: newAnn.date.trim() || formatPktDate(new Date()),
        tag: newAnn.tag.trim() || 'Notice',
        detail: newAnn.detail.trim(),
      },
      ...announcements,
    ];
    setNewAnn({ title: '', date: '', tag: 'Priority', detail: '' });
    persistPortal(next, activities);
  }

  function addActivity(e) {
    e.preventDefault();
    if (!newAct.title.trim()) return;
    const next = [
      {
        id: `act_${Date.now()}`,
        title: newAct.title.trim(),
        date: newAct.date.trim(),
        time: newAct.time.trim(),
        mode: newAct.mode.trim() || 'Online',
      },
      ...activities,
    ];
    setNewAct({ title: '', date: '', time: '', mode: '' });
    persistPortal(announcements, next);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Administration', href: '/admin/dashboard' }, { label: 'Settings' }]}
        title="Settings & Portal Control"
        description="Manage your HR account profile, SMTP delivery, HR team access, public announcements, and workspace appearance."
      />

      {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {notice && <ToastBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Categorized Settings Navigation */}
        <nav
          aria-label="Settings categories"
          className="lg:col-span-3 flex lg:flex-col overflow-x-auto no-scrollbar gap-1 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-2 shadow-soft"
        >
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(tab.id);
                  setError('');
                }}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold whitespace-nowrap text-left transition-colors ${
                  active
                    ? 'bg-[var(--primary-subtle)] text-[var(--primary-text)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Settings Panel */}
        <div className="lg:col-span-9 space-y-5">
          {loading ? (
            <SurfaceCard>
              <DataSkeleton rows={4} />
            </SurfaceCard>
          ) : (
            <>
              {/* 1. Account Profile */}
              {activeTab === 'profile' && (
                <form onSubmit={saveProfileOrNotif}>
                  <SurfaceCard className="p-5 sm:p-6 space-y-5">
                    <div className="border-b border-[var(--surface-border)] pb-4">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Account Profile</h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Your display name and assigned role inside the SectionSoft HR workspace.
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                        <span>Display Name</span>
                        <input
                          className={HR_INPUT_CLASS}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          maxLength={100}
                          required
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                        <span>Email Address (Read-only)</span>
                        <input className={HR_INPUT_CLASS} value={email} readOnly disabled />
                      </label>
                      <div className="sm:col-span-2 rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] p-3.5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-[var(--text-main)]">Assigned Portal Role</p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            Controls access to HR operations, screening records, and position settings.
                          </p>
                        </div>
                        <span className="rounded-md border border-[var(--primary-border)] bg-[var(--primary-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--primary-text)]">
                          {role}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-end pt-2 border-t border-[var(--surface-border)]">
                      <button type="submit" disabled={saving || !name.trim()} className={HR_BTN_PRIMARY}>
                        <Save className="w-4 h-4" />
                        <span>{saving ? 'Saving...' : 'Save Profile'}</span>
                      </button>
                    </div>
                  </SurfaceCard>
                </form>
              )}

              {/* 2. Notifications */}
              {activeTab === 'notifications' && (
                <form onSubmit={saveProfileOrNotif}>
                  <SurfaceCard className="p-5 sm:p-6 space-y-5">
                    <div className="border-b border-[var(--surface-border)] pb-4">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Notification Preferences</h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Control how you receive recruitment activity alerts and candidate status updates.
                      </p>
                    </div>
                    <div className="divide-y divide-[var(--surface-border)]">
                      {[
                        [
                          'inApp',
                          'In-app Workspace Notifications',
                          'Display new candidate submissions and status updates inside the HR header bell.',
                        ],
                        [
                          'email',
                          'Email Workflow Alerts',
                          'Allow email notifications for supported HR recruitment actions.',
                        ],
                      ].map(([key, title, desc]) => (
                        <label
                          key={key}
                          className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0 cursor-pointer"
                        >
                          <div>
                            <span className="block text-sm font-semibold text-[var(--text-main)]">{title}</span>
                            <span className="mt-0.5 block text-xs text-[var(--text-muted)]">{desc}</span>
                          </div>
                          <input
                            type="checkbox"
                            className="mt-1 h-4 w-4 rounded accent-[var(--primary)]"
                            checked={Boolean(notifications[key])}
                            onChange={(e) =>
                              setNotifications((v) => ({ ...v, [key]: e.target.checked }))
                            }
                          />
                        </label>
                      ))}
                    </div>
                    <div className="flex justify-end pt-3 border-t border-[var(--surface-border)]">
                      <button type="submit" disabled={saving} className={HR_BTN_PRIMARY}>
                        <Save className="w-4 h-4" />
                        <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
                      </button>
                    </div>
                  </SurfaceCard>
                </form>
              )}

              {/* 3. Email & SMTP */}
              {activeTab === 'smtp' && (
                <form onSubmit={saveSmtp}>
                  <SurfaceCard className="p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--surface-border)] pb-4">
                      <div>
                        <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
                          Email Delivery (SMTP)
                        </h2>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          Interview details always publish to the applicant portal. Configure SMTP below to also send direct email invitations.
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                          smtp.configured
                            ? 'border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)]'
                            : 'border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-muted)]'
                        }`}
                      >
                        {smtp.configured && <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>{smtp.configured ? 'SMTP Configured' : 'Portal-Only Mode'}</span>
                      </span>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                        <span>SMTP Host</span>
                        <input
                          className={HR_INPUT_CLASS}
                          placeholder="e.g. smtp.gmail.com"
                          value={smtp.host}
                          onChange={(e) => setSmtp((v) => ({ ...v, host: e.target.value }))}
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                        <span>SMTP Port</span>
                        <input
                          type="number"
                          className={HR_INPUT_CLASS}
                          placeholder="587"
                          value={smtp.port}
                          onChange={(e) => setSmtp((v) => ({ ...v, port: e.target.value }))}
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                        <span>SMTP Email / Username</span>
                        <input
                          className={HR_INPUT_CLASS}
                          placeholder="Enter sender email address"
                          value={smtp.user}
                          onChange={(e) => setSmtp((v) => ({ ...v, user: e.target.value }))}
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                        <span>
                          App Password{' '}
                          {smtp.configured && (
                            <span className="font-normal text-[var(--text-muted)]">(leave blank to keep stored)</span>
                          )}
                        </span>
                        <input
                          type="password"
                          autoComplete="new-password"
                          className={HR_INPUT_CLASS}
                          placeholder={smtp.configured ? '•••••••••••• (stored securely)' : 'Enter SMTP app password'}
                          value={smtp.pass}
                          onChange={(e) => setSmtp((v) => ({ ...v, pass: e.target.value }))}
                        />
                      </label>
                      <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)] sm:col-span-2">
                        <span>From Name &amp; Email (Optional)</span>
                        <input
                          className={HR_INPUT_CLASS}
                          placeholder="e.g. SectionSoft HR <careers@sectionsoft.com>"
                          value={smtp.from}
                          onChange={(e) => setSmtp((v) => ({ ...v, from: e.target.value }))}
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--surface-border)]">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <Lock className="w-3.5 h-3.5" />
                        Stored SMTP passwords are write-only and never exposed to the browser.
                      </span>
                      <button type="submit" disabled={smtpSaving} className={HR_BTN_PRIMARY}>
                        <Save className="w-4 h-4" />
                        <span>{smtpSaving ? 'Saving...' : 'Save Email Settings'}</span>
                      </button>
                    </div>
                  </SurfaceCard>
                </form>
              )}

              {/* 4. HR Crew Management */}
              {activeTab === 'crew' && (
                <SurfaceCard className="p-5 sm:p-6 space-y-6">
                  <div className="border-b border-[var(--surface-border)] pb-4">
                    <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
                      HR Crew Management ({crew.length})
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Provision or revoke HR Portal accounts for SectionSoft recruitment staff.
                    </p>
                  </div>

                  <form onSubmit={addCrewMember} className="grid gap-3.5 sm:grid-cols-3">
                    <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                      <span>Full Name *</span>
                      <input
                        className={HR_INPUT_CLASS}
                        required
                        placeholder="Enter team member name"
                        value={newCrew.name}
                        onChange={(e) => setNewCrew((v) => ({ ...v, name: e.target.value }))}
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                      <span>HR Email *</span>
                      <input
                        type="email"
                        className={HR_INPUT_CLASS}
                        required
                        placeholder="member@sectionsoft.com"
                        value={newCrew.email}
                        onChange={(e) => setNewCrew((v) => ({ ...v, email: e.target.value }))}
                      />
                    </label>
                    <label className="space-y-1.5 text-xs font-semibold text-[var(--text-main)]">
                      <span>Password * (min 8 chars)</span>
                      <input
                        type="password"
                        className={HR_INPUT_CLASS}
                        required
                        minLength={8}
                        placeholder="Create strong password"
                        value={newCrew.password}
                        onChange={(e) => setNewCrew((v) => ({ ...v, password: e.target.value }))}
                      />
                    </label>
                    <div className="sm:col-span-3 flex justify-end">
                      <button type="submit" disabled={crewBusy} className={HR_BTN_PRIMARY}>
                        <UserPlus className="w-4 h-4" />
                        <span>{crewBusy ? 'Adding...' : 'Add HR Crew Member'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)]">
                    {crew.map((m) => (
                      <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarInitials name={m.name || 'HR'} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--text-main)] truncate">
                              {m.name}
                              {m.isCurrentUser && (
                                <span className="ml-2 rounded bg-[var(--primary-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--primary-text)]">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] truncate">{m.email}</p>
                          </div>
                        </div>
                        {!m.isCurrentUser && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Remove ${m.name} from HR access?`,
                                description: `Revoke HR Portal access for ${m.email}? This account will no longer be able to sign in to the HR workspace.`,
                                confirmLabel: 'Remove Member',
                                onConfirm: () => removeCrewMember(m),
                              })
                            }
                            className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-subtle)] px-3 text-xs font-semibold text-[var(--danger-fg)] hover:opacity-90"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </SurfaceCard>
              )}

              {/* 5. Public Portal Control */}
              {activeTab === 'portal' && (
                <div className="space-y-5">
                  <SurfaceCard className="p-5 sm:p-6 space-y-4">
                    <div className="border-b border-[var(--surface-border)] pb-3">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)] flex items-center gap-2">
                        <Megaphone className="w-4 h-4 text-[var(--primary-text)]" />
                        <span>Important Announcements ({announcements.length})</span>
                      </h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Published announcements appear in the public careers portal announcements modal.
                      </p>
                    </div>

                    <form onSubmit={addAnnouncement} className="grid gap-3 sm:grid-cols-3">
                      <input
                        className={HR_INPUT_CLASS}
                        required
                        placeholder="Announcement title *"
                        value={newAnn.title}
                        onChange={(e) => setNewAnn((v) => ({ ...v, title: e.target.value }))}
                      />
                      <input
                        className={HR_INPUT_CLASS}
                        placeholder="Display date (optional)"
                        value={newAnn.date}
                        onChange={(e) => setNewAnn((v) => ({ ...v, date: e.target.value }))}
                      />
                      <input
                        className={HR_INPUT_CLASS}
                        placeholder="Tag (Priority / Update)"
                        value={newAnn.tag}
                        onChange={(e) => setNewAnn((v) => ({ ...v, tag: e.target.value }))}
                      />
                      <textarea
                        rows={2}
                        className={`${HR_TEXTAREA_CLASS} sm:col-span-3`}
                        placeholder="Announcement details..."
                        value={newAnn.detail}
                        onChange={(e) => setNewAnn((v) => ({ ...v, detail: e.target.value }))}
                      />
                      <div className="sm:col-span-3 flex justify-end">
                        <button type="submit" disabled={portalSaving} className={HR_BTN_PRIMARY}>
                          <Plus className="w-4 h-4" />
                          <span>Add Announcement</span>
                        </button>
                      </div>
                    </form>

                    <div className="divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)]">
                      {announcements.map((a) => (
                        <div key={a.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-[var(--text-main)]">
                              {a.title}{' '}
                              <span className="ml-1 rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                                {a.tag}
                              </span>
                            </p>
                            {a.detail && <p className="mt-1 text-[var(--text-muted)]">{a.detail}</p>}
                            {a.date && <p className="mt-0.5 text-[11px] text-[var(--text-subtle)]">{a.date}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'Delete announcement?',
                                description: `Remove "${a.title}" from the public portal?`,
                                confirmLabel: 'Delete',
                                onConfirm: () =>
                                  persistPortal(
                                    announcements.filter((item) => item.id !== a.id),
                                    activities
                                  ),
                              })
                            }
                            className="inline-flex items-center gap-1 h-8 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-subtle)] px-2.5 text-xs font-semibold text-[var(--danger-fg)] shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      ))}
                      {!announcements.length && (
                        <p className="py-4 text-xs text-[var(--text-muted)]">No announcements published.</p>
                      )}
                    </div>
                  </SurfaceCard>

                  <SurfaceCard className="p-5 sm:p-6 space-y-4">
                    <div className="border-b border-[var(--surface-border)] pb-3">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)] flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[var(--primary-text)]" />
                        <span>Upcoming Activities ({activities.length})</span>
                      </h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Featured activity appears in the announcement bar on the SectionSoft careers homepage.
                      </p>
                    </div>

                    <form onSubmit={addActivity} className="grid gap-3 sm:grid-cols-2">
                      <input
                        className={HR_INPUT_CLASS}
                        required
                        placeholder="Activity title *"
                        value={newAct.title}
                        onChange={(e) => setNewAct((v) => ({ ...v, title: e.target.value }))}
                      />
                      <input
                        className={HR_INPUT_CLASS}
                        placeholder="Date (e.g. Dec 20, 2026)"
                        value={newAct.date}
                        onChange={(e) => setNewAct((v) => ({ ...v, date: e.target.value }))}
                      />
                      <input
                        className={HR_INPUT_CLASS}
                        placeholder="Time (e.g. 3:00 PM PKT)"
                        value={newAct.time}
                        onChange={(e) => setNewAct((v) => ({ ...v, time: e.target.value }))}
                      />
                      <input
                        className={HR_INPUT_CLASS}
                        placeholder="Mode or venue (e.g. IST Islamabad)"
                        value={newAct.mode}
                        onChange={(e) => setNewAct((v) => ({ ...v, mode: e.target.value }))}
                      />
                      <div className="sm:col-span-2 flex justify-end">
                        <button type="submit" disabled={portalSaving} className={HR_BTN_PRIMARY}>
                          <Plus className="w-4 h-4" />
                          <span>Add Upcoming Activity</span>
                        </button>
                      </div>
                    </form>

                    <div className="divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)]">
                      {activities.map((act) => (
                        <div key={act.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                          <div>
                            <p className="font-semibold text-sm text-[var(--text-main)]">{act.title}</p>
                            <p className="mt-0.5 text-[var(--text-muted)]">
                              {[act.date, act.time, act.mode].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: 'Delete upcoming activity?',
                                description: `Remove "${act.title}" from the public portal schedule?`,
                                confirmLabel: 'Delete',
                                onConfirm: () =>
                                  persistPortal(
                                    announcements,
                                    activities.filter((item) => item.id !== act.id)
                                  ),
                              })
                            }
                            className="inline-flex items-center gap-1 h-8 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-subtle)] px-2.5 text-xs font-semibold text-[var(--danger-fg)] shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      ))}
                      {!activities.length && (
                        <p className="py-4 text-xs text-[var(--text-muted)]">No upcoming activities scheduled.</p>
                      )}
                    </div>
                  </SurfaceCard>
                </div>
              )}

              {/* 6. Appearance & Security */}
              {activeTab === 'appearance' && (
                <div className="space-y-5">
                  <SurfaceCard className="p-5 sm:p-6 space-y-4">
                    <div className="border-b border-[var(--surface-border)] pb-3">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)]">Workspace Appearance</h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Choose your preferred interface color theme across all HR modules.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[
                        { key: 'light', label: 'Light Mode', desc: 'Crisp high-contrast surfaces', icon: Sun },
                        { key: 'dark', label: 'Dark Mode', desc: 'Low-glare slate workspace', icon: Moon },
                        { key: 'system', label: 'System Default', desc: 'Follow OS preference', icon: Monitor },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = themePref === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => applyTheme(opt.key)}
                            className={`rounded-xl border p-4 text-left transition-colors ${
                              active
                                ? 'border-[var(--primary)] bg-[var(--primary-subtle)]'
                                : 'border-[var(--surface-border)] bg-[var(--bg-app)] hover:bg-[var(--surface-muted)]'
                            }`}
                          >
                            <Icon
                              className={`w-5 h-5 mb-2 ${
                                active ? 'text-[var(--primary-text)]' : 'text-[var(--text-muted)]'
                              }`}
                            />
                            <p className="text-sm font-semibold text-[var(--text-main)]">{opt.label}</p>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">{opt.desc}</p>
                          </button>
                        );
                      })}
                    </div>
                  </SurfaceCard>

                  <SurfaceCard className="p-5 sm:p-6 space-y-4">
                    <div className="border-b border-[var(--surface-border)] pb-3">
                      <h2 className="text-[16px] font-semibold text-[var(--text-main)] flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-[var(--success)]" />
                        <span>Security &amp; Portal Isolation</span>
                      </h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Active access controls protecting SectionSoft HR data and candidate privacy.
                      </p>
                    </div>
                    <ul className="space-y-2.5 text-xs text-[var(--text-muted)]">
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[var(--text-main)]">Dual-Cookie Session Isolation:</strong> HR workspace sessions (`cvscreen_hr_session`) are strictly isolated from applicant sessions and signed with HS256 HTTP-only cookies.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[var(--text-main)]">Role-Based Access Enforcement:</strong> All `/api/admin/*` routes verify active HR role authorization server-side before returning candidate data or CVs.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[var(--text-main)]">Confidential Credential Storage:</strong> Passwords use bcrypt hashing, and SMTP credentials are never exposed in client API payloads.
                        </span>
                      </li>
                    </ul>
                  </SurfaceCard>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm action'}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        variant="danger"
        busy={portalSaving || crewBusy}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
