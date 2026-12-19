import React from 'react';
import Link from 'next/link';

export default function BrandLogo({
  href = '/',
  showTagline = false,
  tagline = 'Internship & Careers Portal',
  size = 'md',
  light = false, // if placed on dark sidebar/footer
  className = '',
}) {
  const iconSizes = {
    sm: 'w-9 h-9',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-xl',
  };

  const content = (
    <div className={`inline-flex items-center gap-2.5 group select-none ${className}`}>
      {/* Official HD SectionSoft Logo */}
      <div
        className={`rounded-xl overflow-hidden shadow-md ring-1 ring-purple-500/30 bg-[#44267A] shrink-0 group-hover:scale-105 transition-transform duration-200 ${
          iconSizes[size] || iconSizes.md
        }`}
      >
        <img
          src="/images/sectionsoft-logo.jpg"
          alt="SectionSoft Logo"
          width={96}
          height={96}
          className="w-full h-full object-cover block"
        />
      </div>

      {/* Brand Wordmark */}
      <div className="flex flex-col">
        <div
          className={`flex items-center gap-1.5 font-extrabold font-heading leading-tight tracking-tight ${
            light ? 'text-white' : 'text-[var(--text-main)]'
          } ${textSizes[size] || textSizes.md}`}
        >
          <span>SectionSoft</span>
        </div>
        {showTagline && (
          <span
            className={`text-[10px] font-medium leading-none mt-0.5 tracking-wide ${
              light ? 'text-slate-400' : 'text-[var(--text-muted)]'
            }`}
          >
            {tagline}
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
