'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { User, Mail, Lock, Phone, MapPin, CircleArrowRight, AlertCircle } from 'lucide-react';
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

function SignupForm() {
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '';
  const redirectPath = getSafeRedirect(redirectParam);
  const loginHref = redirectParam ? `/login?redirect=${encodeURIComponent(redirectPath)}` : '/login';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    city: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create account');
      }

      // Full navigation ensures fresh cookie + purges any pre-signup Router Cache redirects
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
          Create Your Account
        </h1>
        <p className="text-xs text-[var(--text-muted)]">
          {redirectPath.startsWith('/apply/')
            ? 'Create your account once to continue straight to your internship application'
            : 'Apply to internships, submit your CV, and track your application status'}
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
            Full Name *
          </label>
          <div className="relative">
            <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="text"
              required
              placeholder="Enter your full name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text-main)]">
            Email Address *
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="email"
              required
              placeholder="Enter your email address"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--text-main)]">
            Password * (min 8 characters)
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Create a strong password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)] transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              Phone (Optional)
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input
                type="tel"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--text-main)]">
              City (Optional)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input
                type="text"
                placeholder="Enter your city"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)]"
              />
            </div>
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
            Create Account
          </Button>
        </div>
      </form>

      <div className="pt-2 text-center text-xs text-[var(--text-muted)]">
        Already have an account?{' '}
        <Link href={loginHref} prefetch={false} className="font-semibold text-[var(--primary)] hover:underline">
          Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ApplicantSignupPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-[var(--bg-app)] p-4 sm:p-6 transition-colors">
      {/* Top Bar */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <BrandLogo size="md" />
        <ThemeToggle />
      </div>

      {/* Signup Card */}
      <div className="w-full max-w-md mx-auto my-8">
        <Suspense fallback={<div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading signup...</div>}>
          <SignupForm />
        </Suspense>
      </div>

      {/* Footer */}
      <div className="text-center text-[11px] text-[var(--text-subtle)] py-2">
        &copy; {new Date().getFullYear()} SectionSoft (Pvt.) Ltd. All rights reserved.
      </div>
    </div>
  );
}
