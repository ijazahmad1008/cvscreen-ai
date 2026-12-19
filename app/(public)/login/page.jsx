'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Mail, Lock, CircleArrowRight, AlertCircle } from 'lucide-react';
import BrandLogo from '@/components/ui/BrandLogo';
import Button from '@/components/ui/Button';
import ThemeToggle from '@/components/ui/ThemeToggle';

function getSafeRedirect(raw) {
  if (
    typeof raw === 'string' &&
    raw.startsWith('/') &&
    !raw.startsWith('//') &&
    !raw.startsWith('/login') &&
    !raw.startsWith('/signup') &&
    !raw.startsWith('/admin')
  ) {
    return raw;
  }
  return '/positions';
}

function LoginForm() {
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '';
  const redirectPath = getSafeRedirect(redirectParam);
  const signupHref = redirectParam ? `/signup?redirect=${encodeURIComponent(redirectPath)}` : '/signup';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portal: 'applicant' }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to sign in');
      }

      // Full navigation clears any stale unauthenticated Next.js Router Cache entries
      window.location.assign(redirectPath);
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-2xl p-5 sm:p-8 shadow-card space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold font-heading text-[var(--text-main)]">
          Welcome Back
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Sign in to manage your applications and track your hiring status
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text-main)]">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="email"
              required
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Password
            </label>
            <span className="text-[11px] text-[var(--primary)] hover:underline cursor-pointer">
              Forgot password?
            </span>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            className="w-full"
            iconTrailing={CircleArrowRight}
          >
            Sign In
          </Button>
        </div>
      </form>

      {/* Links */}
      <div className="pt-3 border-t border-[var(--surface-border)] text-center text-xs text-[var(--text-muted)]">
        Don&apos;t have an account?{' '}
        <Link href={signupHref} prefetch={false} className="font-semibold text-[var(--primary)] hover:underline">
          Create one now
        </Link>
      </div>
    </div>
  );
}

export default function ApplicantLoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-app)] p-4 sm:p-6 transition-colors">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <BrandLogo size="md" />
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md mx-auto my-8">
        <Suspense fallback={<div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading login...</div>}>
          <LoginForm />
        </Suspense>
      </div>

      <div className="text-center text-[11px] text-[var(--text-subtle)] py-2">
        &copy; {new Date().getFullYear()} SectionSoft (Pvt.) Ltd. All rights reserved.
      </div>
    </div>
  );
}
