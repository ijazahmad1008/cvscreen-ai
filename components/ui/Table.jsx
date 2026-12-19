import React from 'react';

export function Table({ children, className = '' }) {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-card)]">
      <table className={`w-full text-left text-xs responsive-data-table ${className}`}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ children, className = '' }) {
  return (
    <thead className={`bg-[var(--surface-muted)] text-[var(--text-muted)] border-b border-[var(--surface-border)] ${className}`}>
      {children}
    </thead>
  );
}

export function TableBody({ children, className = '' }) {
  return (
    <tbody className={`divide-y divide-[var(--surface-border)] ${className}`}>
      {children}
    </tbody>
  );
}

export function TableRow({ children, className = '', hover = true, selected = false, onClick }) {
  return (
    <tr
      onClick={onClick}
      className={`transition-colors ${
        selected ? 'bg-[var(--primary-subtle)]/50' : hover ? 'hover:bg-[var(--surface-muted)]/60' : ''
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableHead({ children, className = '' }) {
  return (
    <th className={`px-4 py-3.5 font-semibold text-[var(--text-main)] uppercase tracking-wider text-[11px] ${className}`}>
      {children}
    </th>
  );
}

export function TableCell({ children, className = '', label }) {
  return (
    <td data-label={label || undefined} className={`px-4 py-3.5 text-[var(--text-main)] ${className}`}>
      {children}
    </td>
  );
}

export default Table;
