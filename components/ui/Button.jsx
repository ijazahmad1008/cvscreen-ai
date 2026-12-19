'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  iconLeading: IconLeading,
  iconTrailing: IconTrailing,
  className = '',
  type = 'button',
  onClick,
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100';

  const variants = {
    primary: 'bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-sm',
    secondary: 'bg-[var(--primary-subtle)] hover:opacity-90 text-[var(--primary)] border border-[var(--primary-border)]',
    outline: 'border border-[var(--surface-border)] bg-[var(--surface-card)] hover:bg-[var(--surface-muted)] text-[var(--text-main)]',
    ghost: 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--surface-muted)]',
    danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
    dark: 'bg-[var(--sidebar-bg)] hover:bg-slate-800 text-white',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5',
    md: 'text-sm px-4 py-2 rounded-xl gap-2',
    lg: 'text-base px-6 py-3 rounded-xl gap-2.5 font-semibold',
    icon: 'p-2 rounded-xl',
  };

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : IconLeading ? (
        <IconLeading className="w-4 h-4 shrink-0" />
      ) : null}
      
      {children}

      {!isLoading && IconTrailing && (
        <IconTrailing className="w-4 h-4 shrink-0" />
      )}
    </button>
  );
}
