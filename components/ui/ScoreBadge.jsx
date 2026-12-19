import React from 'react';

export default function ScoreBadge({ score = 0, showLabel = true, size = 'md', className = '' }) {
  const num = Math.round(Number(score) || 0);

  let variantStyles = '';
  let labelText = '';

  if (num >= 80) {
    variantStyles = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60';
    labelText = 'High';
  } else if (num >= 60) {
    variantStyles = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/60';
    labelText = 'Medium';
  } else {
    variantStyles = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800/60';
    labelText = 'Low';
  }

  const sizes = {
    sm: 'text-xs px-2 py-0.5 font-semibold',
    md: 'text-xs px-2.5 py-1 font-bold',
    lg: 'text-sm px-3 py-1.5 font-bold',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${variantStyles} ${sizes[size] || sizes.md} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      <span>{num}%</span>
      {showLabel && <span className="opacity-80 font-medium">({labelText})</span>}
    </span>
  );
}
