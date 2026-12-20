'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Renders a PDF fetched from `src` (same-origin, cookies included) page by page
 * into canvases using PDF.js. Used where the browser's built-in PDF viewer is
 * unavailable (e.g. embedded webviews).
 */
export default function PdfPreview({ src, className = '' }) {
  const containerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setPageCount(0);

    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        // public/pdf.worker.min.mjs is copied from the installed pdfjs-dist version - keep them in sync.
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

        const res = await fetch(src, { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) throw new Error('Could not load the CV file.');
        const data = await res.arrayBuffer();
        const doc = await pdfjs.getDocument({ data }).promise;
        if (cancelled) return;
        setPageCount(doc.numPages);

        const container = containerRef.current;
        if (!container) return;
        container.innerHTML = '';

        for (let pageNo = 1; pageNo <= doc.numPages; pageNo += 1) {
          const page = await doc.getPage(pageNo);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = 'w-full h-auto rounded-xl border border-[var(--surface-border)] bg-white shadow-sm';
          canvas.setAttribute('aria-label', `CV page ${pageNo}`);
          container.appendChild(canvas);
          const ctx = canvas.getContext('2d');
          await page.render({ canvas, canvasContext: ctx, viewport }).promise;
          if (cancelled) return;
        }
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Could not display the CV.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <div className={className}>
      {loading && (
        <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">Rendering CV preview…</p>
      )}
      {error && (
        <p className="mb-2 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-subtle)] px-3 py-2 text-xs font-medium text-[var(--danger-fg)]">
          {error} You can still download the original file.
        </p>
      )}
      {pageCount > 0 && !error && (
        <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">
          {pageCount} page{pageCount === 1 ? '' : 's'}
        </p>
      )}
      <div ref={containerRef} className="space-y-3 max-h-[680px] overflow-auto" />
    </div>
  );
}
