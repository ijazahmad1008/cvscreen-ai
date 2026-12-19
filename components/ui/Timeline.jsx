import React from 'react';
import { Check, Clock, Calendar, AlertCircle } from 'lucide-react';

export default function Timeline({ items = [], className = '' }) {
  if (!items || items.length === 0) return null;

  return (
    <div className={`relative space-y-6 ${className}`}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const status = item.status || 'pending'; // 'completed' | 'upcoming' | 'pending' | 'rejected'

        let circleStyle = 'bg-slate-200 text-slate-500 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
        let statusBadge = (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
            Pending
          </span>
        );
        let Icon = Clock;

        if (status === 'completed') {
          circleStyle = 'bg-emerald-500 text-white border-emerald-600';
          Icon = Check;
          statusBadge = (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800">
              Completed
            </span>
          );
        } else if (status === 'upcoming') {
          circleStyle = 'bg-[var(--primary)] text-white border-[var(--primary)] ring-4 ring-blue-500/20 animate-pulse';
          Icon = item.icon || Calendar;
          statusBadge = (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-800">
              Upcoming
            </span>
          );
        } else if (status === 'rejected') {
          circleStyle = 'bg-rose-500 text-white border-rose-600';
          Icon = AlertCircle;
          statusBadge = (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800">
              Declined
            </span>
          );
        }

        return (
          <div key={item.id || index} className="relative flex items-start gap-4">
            {/* Connecting line */}
            {!isLast && (
              <div
                className={`absolute left-4 top-8 -bottom-6 w-0.5 ${
                  status === 'completed'
                    ? 'bg-emerald-400 dark:bg-emerald-700'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            )}

            {/* Node Icon */}
            <div
              className={`relative z-10 w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 shadow-sm transition-colors ${circleStyle}`}
            >
              <Icon className="w-4 h-4" />
            </div>

            {/* Content card */}
            <div className="flex-1 pb-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h4 className="text-sm font-semibold font-heading text-[var(--text-main)]">
                  {item.title}
                </h4>
                <div className="flex items-center gap-2">
                  {item.date && (
                    <span className="text-xs text-[var(--text-muted)]">{item.date}</span>
                  )}
                  {statusBadge}
                </div>
              </div>

              {item.description && (
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
