'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  UploadCloud,
  Users,
  Briefcase,
  FileCheck,
  Bookmark,
  Calendar,
  Sliders,
  BarChart2,
  Settings,
  HelpCircle,
  Search,
  Menu,
  X,
  ChevronDown,
  LogOut,
  UserCircle,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowRight,
} from 'lucide-react';
import NotificationBell from '@/components/notifications/NotificationBell';
import ThemeToggle from '@/components/ui/ThemeToggle';
import BrandLogo from '@/components/ui/BrandLogo';

const NAV_GROUPS = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    id: 'recruitment',
    label: 'Recruitment',
    items: [
      { href: '/admin/candidates', label: 'Candidates', icon: Users },
      { href: '/admin/positions', label: 'Positions', icon: Briefcase },
      { href: '/admin/screening', label: 'Screening Results', icon: FileCheck },
      { href: '/admin/shortlisted', label: 'Shortlisted', icon: Bookmark },
      { href: '/admin/interviews', label: 'Interviews', icon: Calendar },
      { href: '/admin/upload-cvs', label: 'Bulk Intake', icon: UploadCloud },
    ],
  },
  {
    id: 'analytics',
    label: 'Analytics',
    items: [
      { href: '/admin/criteria', label: 'Evaluation Criteria', icon: Sliders },
      { href: '/admin/reports', label: 'Reports', icon: BarChart2 },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    items: [
      { href: '/admin/settings', label: 'Settings', icon: Settings },
      { href: '/admin/help', label: 'Help & Directory', icon: HelpCircle },
    ],
  },
];

const FLAT_NAV = NAV_GROUPS.flatMap((g) => g.items);

function initials(name = 'HR') {
  return (
    String(name || 'HR')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'HR'
  );
}

export default function AdminShell({ children, user = { name: 'HR User', email: '', role: 'hr' } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarProfileOpen, setSidebarProfileOpen] = useState(false);
  const [headerProfileOpen, setHeaderProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Global search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchCandidates, setSearchCandidates] = useState(null);
  const [loadingSearch, setLoadingSearch] = useState(false);

  const drawerRef = useRef(null);
  const searchBoxRef = useRef(null);
  const searchInputRef = useRef(null);
  const headerMenuRef = useRef(null);
  const sidebarMenuRef = useRef(null);

  const roleLabel = String(user?.role || 'hr').toLowerCase() === 'admin' ? 'Administrator' : 'HR Manager';

  // Restore sidebar collapsed state safely after mount (prevents SSR hydration mismatch)
  useEffect(() => {
    try {
      const saved = localStorage.getItem('sectionsoft-hr-sidebar-collapsed');
      if (saved === '1') setCollapsed(true);
    } catch {
      /* ignore storage errors */
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sectionsoft-hr-sidebar-collapsed', next ? '1' : '0');
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // Global keyboard shortcut (Ctrl+K or /) to focus search
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (
        event.key === '/' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (event.key === 'Escape') {
        setSearchOpen(false);
        setHeaderProfileOpen(false);
        setSidebarProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Outside click handlers for dropdowns
  useEffect(() => {
    const onClick = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
      if (headerMenuRef.current && !headerMenuRef.current.contains(event.target)) {
        setHeaderProfileOpen(false);
      }
      if (sidebarMenuRef.current && !sidebarMenuRef.current.contains(event.target)) {
        setSidebarProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Mobile drawer accessibility
  useEffect(() => {
    if (!sidebarOpen) return;
    const oldOverflow = document.body.style.overflow;
    const close = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    document.addEventListener('keydown', close);
    document.body.style.overflow = 'hidden';
    drawerRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', close);
      document.body.style.overflow = oldOverflow;
    };
  }, [sidebarOpen]);

  // Lazily load candidate list once when global search opens
  async function ensureSearchIndex() {
    if (searchCandidates !== null || loadingSearch) return;
    setLoadingSearch(true);
    try {
      const res = await fetch('/api/admin/candidates', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setSearchCandidates(Array.isArray(data.candidates) ? data.candidates : []);
      } else {
        setSearchCandidates([]);
      }
    } catch {
      setSearchCandidates([]);
    } finally {
      setLoadingSearch(false);
    }
  }

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchedPages = FLAT_NAV.filter((item) => !q || item.label.toLowerCase().includes(q)).slice(0, 4);
    const matchedCandidates = (searchCandidates || [])
      .filter((c) => {
        if (!q) return false;
        const hay = [
          c.personal?.name,
          c.personal?.email,
          c.position?.title,
          c.trackingId,
          ...(c.skills || []),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 5);
    return { matchedPages, matchedCandidates };
  }, [searchQuery, searchCandidates]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    if (q) {
      router.push(`/admin/candidates?q=${encodeURIComponent(q)}`);
    } else {
      router.push('/admin/candidates');
    }
  }

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portal: 'hr' }),
      });
      if (!response.ok) throw new Error('Unable to sign out. Please try again.');
      window.location.assign('/admin/login');
    } catch (error) {
      console.error('Sign out failed:', error.message);
      setLoggingOut(false);
    }
  }

  const headerProfileMenu = (
    <div
      role="menu"
      className="absolute right-0 top-full z-[70] mt-2 w-56 rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] p-1.5 text-[var(--text-main)] shadow-xl"
    >
      <div className="border-b border-[var(--surface-border)] px-3 py-2.5 mb-1">
        <p className="truncate text-sm font-semibold text-[var(--text-main)]">{user?.name || 'HR User'}</p>
        <p className="truncate text-xs text-[var(--text-muted)]">{user?.email || ''}</p>
        <span className="mt-1.5 inline-block rounded bg-[var(--primary-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--primary-text)]">
          {roleLabel}
        </span>
      </div>
      <Link
        role="menuitem"
        href="/admin/settings"
        onClick={() => setHeaderProfileOpen(false)}
        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--surface-muted)] transition-colors"
      >
        <UserCircle size={15} className="text-[var(--text-muted)]" />
        <span>Account &amp; Settings</span>
      </Link>
      <button
        role="menuitem"
        type="button"
        onClick={logout}
        disabled={loggingOut}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--danger-fg)] hover:bg-[var(--danger-subtle)] disabled:opacity-50 transition-colors"
      >
        <LogOut size={15} />
        <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
      </button>
    </div>
  );

  const renderSidebarContent = (isCompact) => (
    <div className="flex h-full flex-col bg-[var(--sidebar-bg)] text-slate-300 select-none">
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-[var(--sidebar-border)] ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {isCompact ? (
          <Link
            href="/admin/dashboard"
            title="SectionSoft HR Portal"
            className="w-9 h-9 rounded-lg overflow-hidden bg-[#44267A] ring-1 ring-purple-400/40 shrink-0 block"
          >
            <img src="/images/sectionsoft-logo.jpg" alt="SectionSoft" className="w-full h-full object-cover" />
          </Link>
        ) : (
          <div onClick={() => setSidebarOpen(false)} className="min-w-0">
            <BrandLogo
              href="/admin/dashboard"
              light={true}
              size="sm"
              showTagline={true}
              tagline="HR Recruitment"
            />
          </div>
        )}
        {!isCompact && (
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <PanelLeftClose size={16} />
          </button>
        )}
      </div>

      {/* Expand trigger when collapsed */}
      {isCompact && (
        <div className="hidden lg:flex justify-center pt-3 pb-1">
          <button
            type="button"
            onClick={toggleCollapsed}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <PanelLeftOpen size={16} />
          </button>
        </div>
      )}

      {/* Grouped Navigation (no visible scrollbar track) */}
      <nav
        aria-label="HR navigation"
        className={`flex-1 overflow-y-auto no-scrollbar py-4 space-y-5 ${isCompact ? 'px-2' : 'px-3'}`}
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.id} className="space-y-1">
            {!isCompact ? (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {group.label}
              </p>
            ) : (
              <div className="mx-2 my-1 border-t border-slate-800/80 first:hidden" aria-hidden="true" />
            )}
            {group.items.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href || (href !== '/admin/dashboard' && pathname?.startsWith(`${href}/`));
              return (
                <Link
                  key={href}
                  href={href}
                  title={isCompact ? label : undefined}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={`group relative flex items-center rounded-lg text-[13px] font-medium transition-colors duration-150 ${
                    isCompact ? 'justify-center h-10 w-full px-0' : 'gap-2.5 px-2.5 py-2'
                  } ${
                    active
                      ? 'bg-[var(--sidebar-item-active)] text-white font-semibold'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  {active && !isCompact && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-blue-400"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    size={17}
                    className={`shrink-0 ${active ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'}`}
                  />
                  {!isCompact && <span className="truncate">{label}</span>}
                  {isCompact && (
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute left-full ml-3 z-50 whitespace-nowrap rounded-md bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-medium text-white shadow-lg opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150"
                    >
                      {label}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Account Control */}
      <div
        ref={sidebarMenuRef}
        className={`relative shrink-0 border-t border-[var(--sidebar-border)] ${isCompact ? 'p-2' : 'p-3'}`}
      >
        <button
          type="button"
          aria-expanded={sidebarProfileOpen}
          aria-haspopup="menu"
          title={isCompact ? `${user?.name || 'HR User'} (${roleLabel})` : undefined}
          onClick={() => {
            setSidebarProfileOpen((v) => !v);
            setHeaderProfileOpen(false);
          }}
          className={`flex w-full items-center rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800/90 transition-colors ${
            isCompact ? 'justify-center p-1.5' : 'gap-2.5 p-2 text-left'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#6D28D9] text-xs font-bold text-white">
            {initials(user?.name)}
          </span>
          {!isCompact && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-white">
                  {user?.name || 'HR User'}
                </span>
                <span className="block truncate text-[11px] text-slate-400">{roleLabel}</span>
              </span>
              <ChevronDown size={14} className="text-slate-400 shrink-0" />
            </>
          )}
        </button>

        {sidebarProfileOpen && (
          <div
            role="menu"
            className={`absolute bottom-full mb-2 z-[70] rounded-xl border border-slate-700 bg-slate-900 p-1.5 text-white shadow-2xl ${
              isCompact ? 'left-2 w-52' : 'left-3 right-3'
            }`}
          >
            <div className="border-b border-slate-800 px-2.5 py-2 mb-1">
              <p className="truncate text-xs font-semibold text-white">{user?.name || 'HR User'}</p>
              <p className="truncate text-[11px] text-slate-400">{user?.email || ''}</p>
            </div>
            <Link
              role="menuitem"
              href="/admin/settings"
              onClick={() => setSidebarProfileOpen(false)}
              className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800"
            >
              <UserCircle size={14} />
              <span>Account Settings</span>
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={logout}
              disabled={loggingOut}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-rose-400 hover:bg-slate-800 disabled:opacity-50"
            >
              <LogOut size={14} />
              <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-main)] lg:flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-[var(--sidebar-border)] transition-[width] duration-200 ease-out lg:block ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[80] flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="HR navigation menu"
        >
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <div
            ref={drawerRef}
            tabIndex={-1}
            className="relative z-10 h-full w-64 max-w-[82vw] shadow-2xl outline-none"
          >
            {renderSidebarContent(false)}
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Main Application Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Global 64px Enterprise Header */}
        <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[var(--surface-border)] bg-[var(--surface-card)]/95 backdrop-blur-sm px-4 sm:px-6 transition-colors">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Open HR navigation"
              aria-expanded={sidebarOpen}
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)] lg:hidden shrink-0"
            >
              <Menu size={18} />
            </button>

            {/* Keyboard-accessible Global Search */}
            <div ref={searchBoxRef} className="relative w-full max-w-md hidden sm:block">
              <form onSubmit={handleSearchSubmit} role="search">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => {
                    setSearchOpen(true);
                    ensureSearchIndex();
                  }}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                    ensureSearchIndex();
                  }}
                  aria-label="Search candidates, positions, skills, or HR pages"
                  placeholder="Search candidates, skills, or pages..."
                  className="h-9 w-full rounded-lg border border-[var(--surface-border)] bg-[var(--surface-muted)]/70 pl-9 pr-14 text-xs text-[var(--text-main)] placeholder-[var(--text-subtle)] transition-colors focus:border-[var(--primary)] focus:bg-[var(--surface-card)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20"
                />
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center rounded border border-[var(--surface-border)] bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                  Ctrl K
                </kbd>
              </form>

              {searchOpen && (
                <div
                  role="listbox"
                  aria-label="Search results"
                  className="absolute left-0 right-0 top-full mt-1.5 z-50 overflow-hidden rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] shadow-xl"
                >
                  {searchQuery.trim() && (
                    <div className="border-b border-[var(--surface-border)] p-1.5">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Candidates
                      </p>
                      {loadingSearch ? (
                        <p className="px-2.5 py-2 text-xs text-[var(--text-muted)]">Searching candidates...</p>
                      ) : searchResults.matchedCandidates.length > 0 ? (
                        searchResults.matchedCandidates.map((c) => (
                          <Link
                            key={c.id}
                            href={`/admin/candidates/${c.id}`}
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-[var(--surface-muted)] transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[var(--text-main)]">
                                {c.personal?.name || 'Unnamed Candidate'}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-muted)]">
                                {c.position?.title || c.personal?.email || ''}
                              </p>
                            </div>
                            <ArrowRight size={13} className="shrink-0 text-[var(--text-subtle)]" />
                          </Link>
                        ))
                      ) : (
                        <p className="px-2.5 py-2 text-xs text-[var(--text-muted)]">
                          No candidates matched &ldquo;{searchQuery.trim()}&rdquo;.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="p-1.5">
                    <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Workspace Pages
                    </p>
                    {searchResults.matchedPages.map((page) => {
                      const Icon = page.icon;
                      return (
                        <Link
                          key={page.href}
                          href={page.href}
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--surface-muted)] transition-colors"
                        >
                          <span className="flex items-center gap-2">
                            <Icon size={14} className="text-[var(--text-muted)]" />
                            <span>{page.label}</span>
                          </span>
                          <ArrowRight size={12} className="text-[var(--text-subtle)]" />
                        </Link>
                      );
                    })}
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="mt-1 flex w-full items-center justify-between rounded-lg border-t border-[var(--surface-border)] px-2.5 py-2 text-xs font-semibold text-[var(--primary-text)] hover:bg-[var(--primary-subtle)] transition-colors"
                      >
                        <span>View all candidate matches for &ldquo;{searchQuery.trim()}&rdquo;</span>
                        <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Refined Semantic AI Status Indicator */}
            <div
              className="hidden md:inline-flex items-center gap-2 rounded-lg border border-[var(--success-border)] bg-[var(--success-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--success-fg)]"
              title="Automated CV extraction and weighted criteria scoring is operational"
            >
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" aria-hidden="true" />
              <span>AI Screening Active</span>
            </div>

            <ThemeToggle />
            <NotificationBell audience="staff" />

            <div ref={headerMenuRef} className="relative pl-1 border-l border-[var(--surface-border)]">
              <button
                type="button"
                aria-expanded={headerProfileOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setHeaderProfileOpen((v) => !v);
                  setSidebarProfileOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-[var(--surface-muted)] transition-colors"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6D28D9] text-xs font-bold text-white">
                  {initials(user?.name)}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-[128px] truncate text-xs font-semibold text-[var(--text-main)]">
                    {user?.name || 'HR User'}
                  </span>
                  <span className="block text-[11px] text-[var(--text-muted)]">{roleLabel}</span>
                </span>
                <ChevronDown size={14} className="text-[var(--text-muted)] hidden sm:block" />
              </button>
              {headerProfileOpen && headerProfileMenu}
            </div>
          </div>
        </header>

        {/* Main Workspace Viewport */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
