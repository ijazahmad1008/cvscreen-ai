'use client';

import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, X, AlertCircle } from 'lucide-react';
import Button from './Button';

export default function Dropzone({
  file,
  onFileSelect,
  onFileRemove,
  accept = '.pdf,.doc,.docx',
  maxSizeMb = 10,
  label = 'Upload Your CV',
  sublabel = 'Upload your latest CV in PDF, DOC or DOCX format (Max 10MB)',
  className = '',
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const validateAndSelect = (selectedFile) => {
    setError(null);
    if (!selectedFile) return;

    // Check size
    const sizeMb = selectedFile.size / (1024 * 1024);
    if (sizeMb > maxSizeMb) {
      setError(`File exceeds maximum size of ${maxSizeMb}MB.`);
      return;
    }

    // Check type/extension
    const ext = '.' + selectedFile.name.split('.').pop().toLowerCase();
    const acceptedExts = accept.split(',').map((e) => e.trim().toLowerCase());
    if (!acceptedExts.includes(ext)) {
      setError(`Unsupported file format. Please upload ${accept}.`);
      return;
    }

    onFileSelect(selectedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelect(e.dataTransfer.files[0]);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 KB';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    return `${Math.round(bytes / 1024)} KB`;
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {label && (
        <label className="block text-sm font-semibold font-heading text-[var(--text-main)]">
          {label}
        </label>
      )}

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            validateAndSelect(e.target.files[0]);
          }
        }}
        className="hidden"
      />

      {file ? (
        /* Selected File Card */
        <div className="flex items-center justify-between p-4 bg-[var(--surface-card)] rounded-2xl border border-[var(--surface-border)] shadow-soft">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 flex items-center justify-center shrink-0 border border-red-200 dark:border-red-900">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-[var(--text-main)] truncate">
                  {file.name}
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {formatSize(file.size)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (inputRef.current) inputRef.current.value = '';
              onFileRemove();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 p-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
      ) : (
        /* Empty Upload Dropzone */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => inputRef.current && inputRef.current.click()}
          className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 ${
            isDragOver
              ? 'border-[var(--primary)] bg-[var(--primary-subtle)] scale-[1.01]'
              : 'border-[var(--surface-border)] bg-[var(--surface-card)] hover:border-[var(--primary)]/50 hover:bg-[var(--surface-muted)]/50'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[var(--primary-subtle)] text-[var(--primary)] flex items-center justify-center mb-3 shadow-sm border border-[var(--primary-border)]">
            <UploadCloud className="w-6 h-6" />
          </div>

          <p className="text-sm font-semibold text-[var(--text-main)]">
            Drag &amp; drop your CV here
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm">
            {sublabel}
          </p>

          <div className="mt-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current && inputRef.current.click();
              }}
            >
              Choose File
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 mt-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
