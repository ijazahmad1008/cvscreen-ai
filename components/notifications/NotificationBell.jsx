'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Loader2, LogIn } from 'lucide-react';

export default function NotificationBell({ audience = 'applicant', signedIn = true }) {
  const endpoint = audience === 'staff' ? '/api/admin/notifications' : '/api/applicant/notifications';
  const storageKey = `cvscreen:${audience}:notifications-read`;
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  const load = useCallback(async (showLoading = false) => {
    if (!signedIn) return;
    if (showLoading) setLoading(true);
    try {
      const response = await fetch(endpoint, { cache: 'no-store', credentials: 'same-origin' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Notifications are temporarily unavailable.');
      setItems(Array.isArray(body.notifications) ? body.notifications : []);
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load notifications.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [endpoint, signedIn]);

  useEffect(() => {
    if (!signedIn) {
      setItems([]);
      setError('');
      return;
    }
    try { setReadIds(JSON.parse(localStorage.getItem(storageKey) || '[]')); } catch { setReadIds([]); }
    load(true);
    const timer = window.setInterval(() => load(false), 20000);
    return () => window.clearInterval(timer);
  }, [load, signedIn, storageKey]);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const unread = useMemo(() => items.filter((item) => !readIds.includes(item.id)), [items, readIds]);
  function markAllRead() {
    const next = [...new Set([...readIds, ...items.map((item) => item.id)])];
    setReadIds(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* storage may be disabled */ }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Notifications${signedIn && unread.length ? `, ${unread.length} unread` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen((value) => {
            const next = !value;
            if (next && signedIn) load(false);
            return next;
          });
        }}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)] shadow-sm"
      >
        <Bell size={17} />
        {signedIn && unread.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        )}
      </button>

      {open && (
        <section
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-[4.25rem] z-[70] sm:inset-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[380px] overflow-hidden rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] shadow-2xl"
        >
          <header className="flex items-center justify-between border-b border-[var(--surface-border)] px-4 py-3">
            <div>
              <h3 className="text-sm font-bold">Notifications</h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                {!signedIn
                  ? 'Sign in to view updates'
                  : unread.length
                    ? `${unread.length} unread`
                    : 'You are up to date'}
              </p>
            </div>
            {signedIn && (
              <button
                type="button"
                onClick={markAllRead}
                disabled={!unread.length}
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-[var(--surface-muted)] disabled:opacity-40"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </header>

          {!signedIn ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-[var(--text-muted)]">
                Sign in to track your application status changes and interview updates.
              </p>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 transition"
              >
                <LogIn size={14} /> Log In
              </Link>
            </div>
          ) : (
            <>
              {loading && !items.length && (
                <div className="flex items-center justify-center gap-2 p-6 text-xs text-[var(--text-muted)]">
                  <Loader2 size={15} className="animate-spin" /> Loading notifications…
                </div>
              )}
              {error && <p role="alert" className="px-4 py-3 text-xs text-rose-600">{error}</p>}
              <div className="max-h-[min(65vh,420px)] overflow-y-auto">
                {items.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href || (audience === 'staff' ? '/admin/candidates' : '/applications')}
                    onClick={() => {
                      if (!readIds.includes(item.id)) {
                        const next = [...readIds, item.id];
                        setReadIds(next);
                        try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
                      }
                      setOpen(false);
                    }}
                    className={`block border-b border-[var(--surface-border)] px-4 py-3 transition-colors hover:bg-[var(--surface-muted)] ${!readIds.includes(item.id) ? 'bg-blue-500/[0.06]' : ''}`}
                  >
                    <div className="flex gap-2">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${readIds.includes(item.id) ? 'bg-transparent' : 'bg-blue-600'}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold">{item.title}</p>
                        <p className="mt-1 text-[11px] leading-5 text-[var(--text-muted)]">{item.description}</p>
                        <p className="mt-1 text-[10px] text-[var(--text-subtle)]">{item.when || 'Recently'}</p>
                      </div>
                    </div>
                  </Link>
                ))}
                {!loading && !error && !items.length && (
                  <p className="p-7 text-center text-xs text-[var(--text-muted)]">No notifications yet.</p>
                )}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
