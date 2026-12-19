'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  Users,
  Info,
  X,
} from 'lucide-react';
import {
  PageHeader,
  SurfaceCard,
  ToastBanner,
  HR_BTN_PRIMARY,
  HR_BTN_SECONDARY,
} from '@/components/admin/AdminUI';

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const n = text[i + 1];
    if (c === '"' && quoted && n === '"') {
      cell += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (c === ',' && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && n === '\n') i++;
      row.push(cell);
      if (row.some((x) => x.trim())) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += c;
    }
  }
  row.push(cell);
  if (row.some((x) => x.trim())) rows.push(row);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one candidate row.');
  }
  const headers = rows
    .shift()
    .map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, '_'));
  return rows.map((cols) => Object.fromEntries(headers.map((h, i) => [h, (cols[i] || '').trim()])));
}

const CSV_TEMPLATE =
  'name,email,phone,city,positionId,degree,university,graduationYear,cgpa,skills,experience,company,linkedin,github\nFull Name,applicant@example.com,+920000000000,Islamabad,,BS Computer Science,University Name,2027,3.5,"JavaScript; React; SQL",Software Intern,Organization Name,,';

export default function BulkIntakeClient() {
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const currentStage = result ? 3 : rows.length > 0 ? 3 : file ? 2 : 1;

  async function chooseFile(selectedFile) {
    setFile(selectedFile || null);
    setError('');
    setResult(null);
    setRows([]);
    if (!selectedFile) return;
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setError('Invalid file type. Please select a .csv spreadsheet file.');
      return;
    }
    if (selectedFile.size > 2 * 1024 * 1024) {
      setError('CSV file must be 2 MB or smaller.');
      return;
    }
    try {
      const parsed = parseCSV(await selectedFile.text());
      if (parsed.length > 500) {
        setError(`Detected ${parsed.length} rows. Maximum allowed per import is 500 records.`);
      }
      setRows(parsed);
    } catch (e) {
      setError(e.message);
    }
  }

  async function importRows() {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const r = await fetch('/api/admin/candidates/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Import failed on server.');
      setResult(d);
      setRows([]);
      setFile(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  function downloadTemplate() {
    const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sectionsoft-bulk-intake-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const previewCols = rows.length ? Object.keys(rows[0]).slice(0, 6) : [];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Recruitment', href: '/admin/dashboard' }, { label: 'Bulk Intake' }]}
        title="Bulk Candidate Intake"
        description="Guided 3-step CSV import for batch onboarding candidate records with automatic duplicate email protection."
        actions={
          <button type="button" onClick={downloadTemplate} className={HR_BTN_SECONDARY}>
            <Download className="w-4 h-4" />
            <span>Download CSV Template</span>
          </button>
        }
      />

      {/* 3-Step Visual Workflow Indicator */}
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Import workflow steps">
        {[
          { step: 1, title: 'Prepare CSV Template', desc: 'Include required name & email' },
          { step: 2, title: 'Upload Candidate File', desc: 'Max 500 records · up to 2 MB' },
          { step: 3, title: 'Validate & Import', desc: 'Preview rows and confirm' },
        ].map((s) => {
          const done = currentStage > s.step || Boolean(result);
          const active = currentStage === s.step && !result;
          return (
            <li
              key={s.step}
              className={`rounded-xl border p-3.5 flex items-center gap-3 transition-colors ${
                active
                  ? 'border-[var(--primary)] bg-[var(--primary-subtle)]'
                  : done
                  ? 'border-[var(--success-border)] bg-[var(--success-subtle)]'
                  : 'border-[var(--surface-border)] bg-[var(--surface-card)]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                  done
                    ? 'bg-[var(--success)] text-white'
                    : active
                    ? 'bg-[var(--primary)] text-white'
                    : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                }`}
              >
                {done ? <CheckCircle2 className="w-4 h-4" /> : s.step}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-main)] truncate">{s.title}</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{s.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {error && <ToastBanner tone="error" message={error} onDismiss={() => setError('')} />}

      {/* Stage 1: Template Specification */}
      <SurfaceCard className="p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-main)]">
              1. Prepare Your CSV Spreadsheet
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Required columns: <strong className="text-[var(--text-main)]">name</strong> and{' '}
              <strong className="text-[var(--text-main)]">email</strong>. Existing candidate emails are automatically skipped.
            </p>
          </div>
          <button type="button" onClick={downloadTemplate} className={`${HR_BTN_SECONDARY} h-8 px-3 text-xs`}>
            <Download className="w-3.5 h-3.5" />
            <span>Template (.csv)</span>
          </button>
        </div>
        <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] p-3.5 text-xs text-[var(--text-muted)] leading-relaxed">
          <strong className="text-[var(--text-main)]">Supported columns:</strong>{' '}
          name, email, phone, city, positionId, degree, university, graduationYear, cgpa, skills, experience, company, linkedin, github. Separate multiple skills with semicolons (<code>;</code>).
        </div>
      </SurfaceCard>

      {/* Stage 2: Drag & Drop Upload Area */}
      <SurfaceCard className="p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text-main)]">
              2. Upload Candidate File
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Drop your CSV file below or browse your computer to validate rows before importing.
            </p>
          </div>
          {file && (
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setRows([]);
                setError('');
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--danger)]"
            >
              <X className="w-3.5 h-3.5" />
              Clear file
            </button>
          )}
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            chooseFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? 'border-[var(--primary)] bg-[var(--primary-subtle)]'
              : 'border-[var(--surface-border)] bg-[var(--bg-app)]/60 hover:border-[var(--primary)]/60'
          }`}
        >
          <span className="w-12 h-12 rounded-xl border border-[var(--success-border)] bg-[var(--success-subtle)] text-[var(--success-fg)] flex items-center justify-center mb-3">
            <FileSpreadsheet className="w-6 h-6" />
          </span>
          <span className="text-sm font-semibold text-[var(--text-main)]">
            {file ? file.name : 'Drag & drop CSV file here, or click to browse'}
          </span>
          <span className="mt-1 text-xs text-[var(--text-muted)]">
            CSV format only · Maximum 500 records · Up to 2 MB
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              chooseFile(f);
            }}
          />
        </label>

        {/* Stage 3: Preview & Confirm Import */}
        {rows.length > 0 && (
          <div className="space-y-4 pt-2 border-t border-[var(--surface-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-main)]">
                  3. Review Validation Preview
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Showing first {Math.min(5, rows.length)} of {rows.length} parsed row(s). Records are not saved until you click Import.
                </p>
              </div>
              <span className="rounded-md border border-[var(--primary-border)] bg-[var(--primary-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--primary-text)] tabular-nums">
                {rows.length} ready
              </span>
            </div>

            <div className="overflow-x-auto rounded-lg border border-[var(--surface-border)]">
              <table className="w-full text-left text-xs responsive-data-table">
                <thead className="bg-[var(--surface-muted)]/60 border-b border-[var(--surface-border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <tr>
                    {previewCols.map((k) => (
                      <th key={k} className="px-3 py-2.5">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--surface-border)]">
                  {rows.slice(0, 5).map((r, i) => (
                    <tr key={i}>
                      {previewCols.map((k) => (
                        <td key={k} data-label={k} className="px-3 py-2.5 text-[var(--text-main)]">
                          {r[k] || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {busy && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-[var(--primary-text)]">
                  <span>Importing records to database...</span>
                  <span>Please wait</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div className="h-full w-2/3 rounded-full bg-[var(--primary)] animate-pulse" />
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={busy || rows.length > 500}
                onClick={importRows}
                className={`${HR_BTN_PRIMARY} h-10 px-5`}
              >
                <Upload className="w-4 h-4" />
                <span>{busy ? 'Importing...' : `Confirm & Import ${rows.length} Candidate(s)`}</span>
              </button>
            </div>
          </div>
        )}
      </SurfaceCard>

      {/* Confirmed Backend Import Result */}
      {result && (
        <SurfaceCard className="p-5 border-[var(--success-border)] bg-[var(--success-subtle)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[var(--success-fg)]">
              <CheckCircle2 className="w-5 h-5" />
              <div>
                <h3 className="text-sm font-bold">Import Confirmed by Server</h3>
                <p className="text-xs opacity-90">
                  <strong>{result.created}</strong> candidate record(s) created · <strong>{result.skipped}</strong> skipped
                </p>
              </div>
            </div>
            <Link href="/admin/candidates" className={HR_BTN_PRIMARY}>
              <Users className="w-4 h-4" />
              <span>View Candidates</span>
            </Link>
          </div>

          {result.errors?.length > 0 && (
            <div className="rounded-lg border border-[var(--surface-border)] bg-[var(--surface-card)] p-3.5 max-h-48 overflow-y-auto space-y-1.5 text-xs">
              <p className="font-semibold text-[var(--text-main)] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-[var(--warning)]" />
                Skipped rows &amp; reasons
              </p>
              {result.errors.map((e, i) => (
                <p key={i} className="text-[var(--text-muted)]">
                  Row {e.row}: {e.message}
                </p>
              ))}
            </div>
          )}
        </SurfaceCard>
      )}

      <p className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Info className="w-3.5 h-3.5 shrink-0 text-[var(--info)]" />
        <span>
          Imported candidates enter the Submitted stage and are flagged for manual HR review. CSV import does not upload resume files or run automated CV screening.
        </span>
      </p>
    </div>
  );
}
