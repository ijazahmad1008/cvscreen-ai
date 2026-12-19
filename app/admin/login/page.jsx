'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield, Mail, Lock, CircleArrowRight, AlertCircle } from 'lucide-react';
import BrandLogo from '@/components/ui/BrandLogo';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '/admin/dashboard';
  const redirectPath = requestedRedirect.startsWith('/admin/') && !requestedRedirect.startsWith('//') ? requestedRedirect : '/admin/dashboard';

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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portal: 'admin' }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to authenticate');
      }

      window.location.assign(redirectPath);
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-2xl p-5 sm:p-8 shadow-card space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400 mx-auto flex items-center justify-center border border-purple-200 dark:border-purple-850 shadow-sm">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold font-heading text-[var(--text-main)]">
          HR Portal
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          Sign in with your HR credentials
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
            HR Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="email"
              required
              placeholder="Enter your HR email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text-main)]">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="password"
              required
              placeholder="Enter your HR password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="pt-2">
          <button type="submit" disabled={isLoading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
            {isLoading ? 'Signing in…' : 'Sign In to HR Portal'}
            {!isLoading && <CircleArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </form>

      <div className="text-center text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--surface-border)]">
        Authorized HR personnel only. All access attempts are monitored.
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-app)] p-4 sm:p-6 transition-colors">
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <BrandLogo href="/admin/login" size="md" showTagline={true} tagline="HR Portal" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Secure HR access</span>
      </div>

      <div className="w-full max-w-md mx-auto my-8">
        <Suspense fallback={<div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading HR login...</div>}>
          <AdminLoginForm />
        </Suspense>
      </div>

      <div className="text-center text-[11px] text-[var(--text-subtle)] py-2">
        SectionSoft (Pvt.) Ltd. Protected HR Area &bull; Unauthorized access is prohibited.
      </div>
    </div>
  );
}
