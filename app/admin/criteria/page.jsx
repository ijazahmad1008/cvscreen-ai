import Link from 'next/link';
import { Sliders, CircleArrowRight, Briefcase, MapPin } from 'lucide-react';
import AdminShell from '@/components/layout/AdminShell';
import { getCurrentUser } from '@/lib/auth/guards';
import { positionsRepository, criteriaRepository } from '@/lib/repositories';
import {
  PageHeader,
  SurfaceCard,
  HrStatusBadge,
  EmptyPanel,
  HR_BTN_PRIMARY,
} from '@/components/admin/AdminUI';

export const dynamic = 'force-dynamic';

export default async function CriteriaIndex() {
  const [user, positions] = await Promise.all([
    getCurrentUser(),
    positionsRepository.getAll(),
  ]);

  const enriched = await Promise.all(
    positions.map(async (p) => {
      const crit = await criteriaRepository.getByPositionId(p.id).catch(() => null);
      return { ...p, criteria: crit };
    })
  );

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Analytics', href: '/admin/dashboard' }, { label: 'Evaluation Criteria' }]}
          title="Evaluation Criteria"
          description="Select an internship position to configure weighted scoring rubrics and priority review thresholds."
        />

        {enriched.length === 0 ? (
          <SurfaceCard>
            <EmptyPanel
              icon={Sliders}
              title="No positions available yet"
              description="Create an internship position first before configuring evaluation criteria weights."
              action={
                <Link href="/admin/positions" className={HR_BTN_PRIMARY}>
                  <Briefcase className="w-4 h-4" />
                  <span>Go to Positions</span>
                </Link>
              }
            />
          </SurfaceCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enriched.map((p) => {
              const items = Array.isArray(p.criteria?.items) ? p.criteria.items : [];
              const threshold = p.criteria?.autoFlagThreshold ?? 80;
              return (
                <Link
                  key={p.id}
                  href={`/admin/criteria/${p.id}`}
                  className="group block focus-visible:rounded-xl"
                >
                  <SurfaceCard className="p-5 h-full flex flex-col justify-between gap-4 hover:border-[var(--primary)]/60 transition-colors">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                              {p.department || 'General'}
                            </span>
                            <HrStatusBadge status={p.status} kind="position" />
                          </div>
                          <h2 className="text-[16px] font-semibold text-[var(--text-main)] group-hover:text-[var(--primary-text)] transition-colors">
                            {p.title}
                          </h2>
                          {p.location && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                              <MapPin className="w-3 h-3" />
                              <span>{p.location} · {p.workMode || 'Hybrid'}</span>
                            </p>
                          )}
                        </div>
                        <span className="rounded-lg border border-[var(--surface-border)] bg-[var(--bg-app)] px-2.5 py-1 text-xs font-semibold text-[var(--text-main)] tabular-nums shrink-0">
                          Flag ≥ {threshold}%
                        </span>
                      </div>

                      {items.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {items.map((c) => (
                            <span
                              key={c.key}
                              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                                Number(c.weight) > 0
                                  ? 'border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--text-main)]'
                                  : 'border-transparent bg-[var(--bg-app)] text-[var(--text-subtle)]'
                              }`}
                            >
                              {c.label.split(' ')[0]}: {c.weight}%
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[var(--surface-border)] flex items-center justify-between text-xs font-semibold text-[var(--primary-text)]">
                      <span>Configure Evaluation Weights</span>
                      <CircleArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </SurfaceCard>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
