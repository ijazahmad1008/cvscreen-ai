'use client';

import React from 'react';
import { Check } from 'lucide-react';

export default function Stepper({
  steps = [
    { id: 1, label: 'Personal Details' },
    { id: 2, label: 'Education' },
    { id: 3, label: 'Experience' },
    { id: 4, label: 'Skills' },
    { id: 5, label: 'Review & Submit' },
  ],
  currentStep = 1,
  onStepClick,
  className = '',
}) {
  return (
    <div className={`w-full py-4 ${className}`}>
      <div className="relative flex items-center justify-between">
        {/* Background track line */}
        <div className="absolute left-6 right-6 top-4 h-0.5 bg-slate-200 dark:bg-slate-800 -z-0" />

        {steps.map((step, index) => {
          const stepNum = index + 1;
          const isCompleted = stepNum < currentStep;
          const isCurrent = stepNum === currentStep;
          const isClickable = onStepClick && stepNum <= currentStep;

          return (
            <div
              key={step.id || index}
              onClick={() => isClickable && onStepClick(stepNum)}
              className={`relative z-10 flex flex-col items-center group ${
                isClickable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {/* Step indicator circle */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 shadow-sm ${
                  isCompleted
                    ? 'bg-emerald-500 text-white ring-4 ring-emerald-500/10'
                    : isCurrent
                    ? 'bg-[var(--primary)] text-white ring-4 ring-blue-500/20 scale-105'
                    : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-2 border-slate-300 dark:border-slate-700'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : stepNum}
              </div>

              {/* Step label */}
              <span
                className={`mt-2 text-xs font-medium text-center transition-colors hidden sm:block ${
                  isCurrent
                    ? 'text-[var(--primary)] font-semibold'
                    : isCompleted
                    ? 'text-[var(--text-main)]'
                    : 'text-[var(--text-subtle)]'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
