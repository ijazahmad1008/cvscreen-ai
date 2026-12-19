import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  description = 'An error occurred while loading this data. Please try again.',
  onRetry,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center bg-rose-50/50 dark:bg-rose-950/20 rounded-2xl border border-rose-200 dark:border-rose-900 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400 flex items-center justify-center mb-3">
        <AlertTriangle className="w-6 h-6" />
      </div>

      <h3 className="text-sm font-semibold font-heading text-rose-800 dark:text-rose-200">
        {title}
      </h3>

      <p className="text-xs text-rose-600/90 dark:text-rose-400 max-w-sm mt-1 leading-relaxed">
        {description}
      </p>

      {onRetry && (
        <div className="mt-4">
          <Button
            variant="danger"
            size="sm"
            iconLeading={RotateCcw}
            onClick={onRetry}
          >
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}
