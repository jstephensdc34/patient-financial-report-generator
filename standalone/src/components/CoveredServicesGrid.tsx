import type { CoveredServiceSnapshot } from '@/types';
import { coverageText } from '@/lib/coveredServices';
export function CoveredServicesGrid({ rows = [] }: { rows?: CoveredServiceSnapshot[] }) {
  if (!rows.length) return null;
  return <section className="mb-3" aria-label="Covered Services">
    <h3 className="font-display font-semibold text-primary text-sm mb-2">Covered Services</h3>
    <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2">{rows.map(row => <div key={row.slug} className="flex items-center justify-between gap-1 text-xs bg-secondary rounded p-1.5 break-inside-avoid">
      <span className="text-muted-foreground break-words min-w-0">{row.name}:</span>
      <span className={`font-medium shrink-0 ${row.covered === true ? 'text-success' : row.covered === false ? 'text-destructive' : 'text-muted-foreground'}`}>{coverageText(row.covered)}</span>
    </div>)}</div>
  </section>;
}
