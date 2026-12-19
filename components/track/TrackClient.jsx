'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Search, FileText, CheckCircle2, Clock, Calendar, AlertCircle, CircleArrowRight, Sparkles } from 'lucide-react';
import PublicNav from '@/components/layout/PublicNav';
import Button from '@/components/ui/Button';
import Timeline from '@/components/ui/Timeline';
import ProgressRing from '@/components/ui/ProgressRing';
import ScoreBadge from '@/components/ui/ScoreBadge';
import StatusBadge from '@/components/ui/Badge';

export default function TrackClient({ user }) {
  const [trackingId, setTrackingId] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [applicationData, setApplicationData] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    setError(null);
    setApplicationData(null);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/track?id=${encodeURIComponent(trackingId.trim())}&email=${encodeURIComponent(email.trim())}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Application not found');
      }

      setApplicationData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-main)] transition-colors">
      <PublicNav user={user} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--primary-subtle)] text-[var(--primary)] border border-[var(--primary-border)]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Real-time Status Verification</span>
          </div>
          <h1 className="text-3xl font-extrabold font-heading text-[var(--text-main)]">
            Track Your Application
          </h1>
          <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
            Enter your official Tracking ID and the email address you applied with to check your live application status.
          </p>
        </div>

        {/* Input Lookup Form */}
        <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-2xl p-6 sm:p-8 shadow-card space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5 space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Tracking ID
              </label>
              <input
                type="text"
                required
                placeholder="Enter your application tracking ID"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] uppercase font-mono placeholder:normal-case placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)]"
              />
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <label className="block text-xs font-semibold text-[var(--text-main)]">
                Applicant Email
              </label>
              <input
                type="email"
                required
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[var(--surface-border)] bg-[var(--surface-card)] text-[var(--text-main)] placeholder-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[var(--primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isLoading}
                className="w-full"
                iconTrailing={Search}
              >
                Track
              </Button>
            </div>
          </form>

        </div>

        {/* Results Card */}
        {applicationData && (
          <div className="bg-[var(--surface-card)] border border-[var(--surface-border)] rounded-2xl p-6 sm:p-8 shadow-card space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--surface-border)]">
              <div>
                <span className="text-xs font-mono font-bold text-[var(--primary)]">
                  {applicationData.trackingId}
                </span>
                <h2 className="text-xl font-bold font-heading text-[var(--text-main)] mt-0.5">
                  {applicationData.positionTitle}
                </h2>
                <div className="text-xs text-[var(--text-muted)] mt-1">
                  Candidate: <span className="font-semibold text-[var(--text-main)]">{applicationData.candidateName}</span> &bull; Applied: {applicationData.submittedDate}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <StatusBadge status={applicationData.status} />
              </div>
            </div>

            {/* Scheduled Interview Details */}
            {applicationData.interview && (
              <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface-muted)] p-4 text-xs space-y-1.5">
                <div className="font-bold text-sm text-[var(--text-main)]">
                  Interview Scheduled: {applicationData.interview.date} at {applicationData.interview.time} ({applicationData.interview.mode})
                </div>
                {applicationData.interview.mode === 'On-site' ? (
                  <p className="text-[var(--text-muted)]">
                    Location: <strong className="text-[var(--text-main)]">{applicationData.interview.location || 'TBA'}</strong>
                  </p>
                ) : /^https?:\/\//i.test(applicationData.interview.meetingLink || '') ? (
                  <p>
                    <a
                      href={applicationData.interview.meetingLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[var(--primary)] hover:underline break-all"
                    >
                      Join Meeting Link: {applicationData.interview.meetingLink}
                    </a>
                  </p>
                ) : applicationData.interview.meetingLink ? (
                  <p className="text-[var(--text-muted)]">
                    Meeting Link: <strong className="text-[var(--text-main)]">{applicationData.interview.meetingLink}</strong>
                  </p>
                ) : null}
                {applicationData.interview.deadline && (
                  <p className="text-amber-700 dark:text-amber-300 font-semibold">
                    Response Deadline: {applicationData.interview.deadline}
                  </p>
                )}
                {applicationData.interview.notes && (
                  <p className="text-[var(--text-muted)]">
                    Message from HR: <span className="text-[var(--text-main)]">{applicationData.interview.notes}</span>
                  </p>
                )}
              </div>
            )}

            {/* Application Timeline */}
            <div>
              <h3 className="text-sm font-semibold font-heading text-[var(--text-main)] mb-4">
                Application Progress
              </h3>
              <Timeline items={applicationData.timeline || []} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
