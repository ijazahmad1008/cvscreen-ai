'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Menu, X } from 'lucide-react';
import BrandLogo from '../ui/BrandLogo';
import ThemeToggle from '../ui/ThemeToggle';
import AvatarInitials from '../ui/AvatarInitials';
import HistoryNav from '../ui/HistoryNav';
import NotificationBell from '@/components/notifications/NotificationBell';

export default function PublicNav({ user = null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
      window.location.assign('/');
    }
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/positions', label: 'Internships' },
    { href: '/applications', label: 'My Applications' },
    { href: '/track', label: 'Track Application' },
    { href: '/about', label: 'About & Help' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--surface-border)] bg-[var(--surface-card)] transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[64px] flex items-center justify-between gap-2 sm:gap-4 py-2.5">
        {/* Brand Logo */}
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <BrandLogo size="md" showTagline={false} />
          <HistoryNav className="hidden sm:inline-flex" />

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={link.href === '/applications' ? false : undefined}
                  className={`whitespace-nowrap px-2.5 py-2 rounded-xl transition-colors ${
                    isActive
                      ? 'text-[var(--primary)] bg-[var(--primary-subtle)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Search & Actions (Desktop) */}
        <div className="hidden xl:flex items-center gap-3 w-40 2xl:w-56 shrink-0">
          <form action="/positions" method="get" className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] pointer-events-none" />
            <input
              type="search"
              name="q"
              aria-label="Search internships, companies, or skills"
              placeholder="Search internships, skills..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:bg-[var(--surface-card)] focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-colors"
            />
          </form>
        </div>

        {/* User Actions & Mobile Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <ThemeToggle />

          <NotificationBell
            audience={user && (user.role === 'hr' || user.role === 'admin') ? 'staff' : 'applicant'}
            signedIn={Boolean(user)}
          />

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              <Link href="/profile" className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-[var(--surface-border)] hover:bg-[var(--surface-muted)] transition-colors">
                <AvatarInitials name={user.name || 'User'} size="sm" />
                <span className="text-xs font-semibold text-[var(--text-main)] hidden xl:inline">{user.name}</span>
              </Link>
              <button type="button" onClick={handleLogout} disabled={isLoggingOut} className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--surface-border)] text-[var(--text-main)] hover:bg-[var(--surface-muted)] disabled:opacity-60">
                {isLoggingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Link href="/login" prefetch={false} className="px-3 py-1.5 text-xs font-semibold text-[var(--text-main)] hover:text-[var(--primary)] transition-colors">Log In</Link>
              <Link href="/signup" prefetch={false} className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--surface-border)] text-[var(--text-main)] hover:bg-[var(--surface-muted)]">Sign Up</Link>
              <Link href="/positions" className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--primary)] text-white hover:opacity-90 transition shadow-sm">Apply Now</Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] focus:outline-none"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[var(--surface-border)] bg-[var(--surface-card)] px-4 py-4 space-y-3 shadow-lg">
          <form action="/positions" method="get" className="relative w-full" onSubmit={() => setMobileMenuOpen(false)}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] pointer-events-none" />
            <input
              type="search"
              name="q"
              aria-label="Search internships, companies, or skills"
              placeholder="Search internships, skills..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:bg-[var(--surface-card)] focus:border-[var(--primary)]"
            />
          </form>

          <nav className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  prefetch={link.href === '/applications' ? false : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? 'text-[var(--primary)] bg-[var(--primary-subtle)]'
                      : 'text-[var(--text-main)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-[var(--surface-border)] space-y-2">
            {user ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--surface-muted)] text-sm font-semibold text-[var(--text-main)]"
                >
                  <AvatarInitials name={user.name || 'User'} size="sm" />
                  <span className="truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); handleLogout(); }}
                  disabled={isLoggingOut}
                  className="w-full px-4 py-2.5 text-sm font-semibold rounded-xl border border-[var(--surface-border)] text-[var(--text-main)] hover:bg-[var(--surface-muted)] disabled:opacity-60"
                >
                  {isLoggingOut ? 'Signing out...' : 'Sign Out'}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-3 py-2.5 text-sm font-semibold rounded-xl border border-[var(--surface-border)] text-[var(--text-main)] hover:bg-[var(--surface-muted)]"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-3 py-2.5 text-sm font-semibold rounded-xl border border-[var(--surface-border)] text-[var(--text-main)] hover:bg-[var(--surface-muted)]"
                >
                  Sign Up
                </Link>
                <Link
                  href="/positions"
                  onClick={() => setMobileMenuOpen(false)}
                  className="col-span-2 text-center px-4 py-2.5 text-sm font-semibold rounded-xl bg-[var(--primary)] text-white hover:opacity-90 transition shadow-sm"
                >
                  Apply Now
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
