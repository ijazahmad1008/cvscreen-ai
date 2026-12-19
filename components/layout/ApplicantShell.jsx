'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Search,
  Briefcase,
  User,
  FileCode,
  Settings,
  HelpCircle,
  Menu,
  X,
  Rocket,
  ArrowRight,
  ChevronRight,
  LogOut
} from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import ThemeToggle from '../ui/ThemeToggle';
import AvatarInitials from '../ui/AvatarInitials';
import NotificationBell from '@/components/notifications/NotificationBell';

export default function ApplicantShell({
  children,
  user = { name: 'Ijaz Ahmad', email: 'ijaz@example.com', role: 'Applicant' },
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portal: 'applicant' }),
      });
    } finally {
      setAccountMenuOpen(false);
      window.location.assign('/');
    }
  };
  const drawerRef = useRef(null);
  useEffect(() => {
    if (!sidebarOpen) return;
    const previous = document.activeElement;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') { setSidebarOpen(false); return; }
      if (event.key === 'Tab' && drawerRef.current) {
        const items = drawerRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    document.body.style.overflow = 'hidden';
    drawerRef.current?.focus();
    return () => { document.removeEventListener('keydown', closeOnEscape); document.body.style.overflow = ''; previous?.focus?.(); };
  }, [sidebarOpen]);

  const navItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/positions', label: 'Explore Internships', icon: Search },
    { href: '/applications', label: 'My Applications', icon: Briefcase },
    { href: '/profile', label: 'Profile', icon: User },
    { href: '/resume', label: 'Resume / CV', icon: FileCode },
    { href: '/about', label: 'About & Help', icon: HelpCircle },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--sidebar-bg)] text-slate-300 p-5 justify-between select-none">
      <div className="space-y-6">
        {/* Brand */}
        <div className="px-2 pt-1">
          <BrandLogo
            light={true}
            size="md"
            showTagline={true}
            tagline="SectionSoft Internship Portal"
          />
        </div>

        {/* Navigation list */}
        <nav aria-label="Applicant navigation" className="space-y-1.5 pt-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-[var(--primary)] text-white shadow-md shadow-blue-500/25'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4 pt-4">
        {/* Profile completion card */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-left relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Rocket className="w-4 h-4" />
            </div>
            <Link
              href="/profile"
              className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center hover:bg-blue-500 transition-colors"
            >
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <h4 className="text-xs font-bold text-white">Keep Going!</h4>
          <p className="text-[11px] text-slate-400 mt-0.5">
            You&apos;re one step closer to your dream internship.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full w-3/5" />
            </div>
            <span className="text-[10px] font-semibold text-slate-400">3/5</span>
          </div>
        </div>

        {/* Account menu */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={accountMenuOpen}
            aria-haspopup="menu"
            onClick={() => setAccountMenuOpen((open) => !open)}
            className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800 hover:bg-slate-800/80 text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <AvatarInitials name={user?.name || 'Applicant'} size="sm" />
              <span className="min-w-0">
                <span className="block text-xs font-bold text-white truncate">{user?.name || 'Applicant User'}</span>
                <span className="block text-[10px] text-slate-400 capitalize">{user?.role || 'Applicant'}</span>
              </span>
            </span>
            <ChevronRight className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${accountMenuOpen ? 'rotate-90' : ''}`} />
          </button>
          {accountMenuOpen && (
            <div role="menu" className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-xl z-40">
              <Link role="menuitem" href="/profile" onClick={() => setAccountMenuOpen(false)} className="block rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">My Profile</Link>
              <Link role="menuitem" href="/settings" onClick={() => setAccountMenuOpen(false)} className="block rounded-lg px-3 py-2 text-xs text-slate-200 hover:bg-slate-800">Settings</Link>
              <button role="menuitem" type="button" disabled={isLoggingOut} onClick={handleLogout} className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-950/40 disabled:opacity-60">
                <LogOut className="w-3.5 h-3.5" /> {isLoggingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg-app)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--sidebar-border)] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div id="mobile-navigation-drawer" ref={drawerRef} tabIndex={-1} onTouchStart={(event) => { drawerRef.current.dataset.touchStart = String(event.touches[0].clientX); }} onTouchEnd={(event) => { const start = Number(drawerRef.current?.dataset.touchStart || 0); if (start && start - event.changedTouches[0].clientX > 70) setSidebarOpen(false); }} className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10 outline-none">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--surface-border)] bg-[var(--surface-card)] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 transition-colors">
          <div className="flex flex-1 min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden shrink-0 p-2 rounded-xl border border-[var(--surface-border)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <form action="/positions" method="get" className="relative flex-1 min-w-0 max-w-xs sm:max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] pointer-events-none" />
              <input type="search" name="q" aria-label="Search internships, companies, or skills" placeholder="Search internships..." className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:bg-[var(--surface-card)] focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-colors" />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <NotificationBell audience="applicant" />
            <ThemeToggle />


            <div className="flex items-center gap-2 sm:pl-2 sm:border-l border-[var(--surface-border)]">
              <AvatarInitials name={user?.name || 'Applicant'} size="sm" />
              <span className="text-xs font-semibold text-[var(--text-main)] hidden sm:inline">
                {user?.name}
              </span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
