import React from 'react';
import { Sparkles } from 'lucide-react';

export default function ProgressRing({
  value = 0,
  size = 110,
  strokeWidth = 9,
  title = 'AI Match Score',
  subtitle = null,
  showBadge = true,
  className = '',
}) {
  const percentage = Math.min(100, Math.max(0, Math.round(Number(value) || 0)));
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  let colorStroke = '#2F6BFF';
  let matchQuality = 'Great Match!';
  if (percentage < 60) {
    colorStroke = '#EF4444';
    matchQuality = 'Low Match';
  } else if (percentage < 80) {
    colorStroke = '#F59E0B';
    matchQuality = 'Fair Match';
  } else {
    colorStroke = '#2F6BFF';
    matchQuality = 'Great Match!';
  }

  return (
    <div className={`flex flex-col items-center justify-center p-4 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft text-center ${className}`}>
      {showBadge && title && (
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-purple)] mb-3 bg-purple-50 dark:bg-purple-950/40 px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-800">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{title}</span>
        </div>
      )}

      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="rotate-[-90deg]">
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-slate-100 dark:text-slate-800"
            fill="transparent"
          />
          {/* Progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colorStroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold font-heading text-[var(--text-main)]">
            {percentage}%
          </span>
        </div>
      </div>

      <div className="mt-3">
        <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
          {subtitle || matchQuality}
        </div>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
          Based on skills and profile
        </p>
      </div>
    </div>
  );
}
