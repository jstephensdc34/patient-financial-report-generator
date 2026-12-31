import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { CoveredServiceSnapshot } from '@/types';
import { coverageText } from '@/lib/coveredServices';

export function CoverageEditor({ rows, onChange }: { rows: CoveredServiceSnapshot[]; onChange: (rows: CoveredServiceSnapshot[]) => void }) {
  const change = (slug: string, covered: boolean | null) => onChange(rows.map(row => row.slug === slug ? { ...row, covered } : row));
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{rows.map(row => <div role="group" aria-label={row.name} key={row.slug} className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-secondary/50 border">
    <Checkbox id={`coverage-${row.slug}`} aria-label={row.name} checked={row.covered === null ? 'indeterminate' : row.covered} onCheckedChange={checked => change(row.slug, checked === true)} />
    <Label htmlFor={`coverage-${row.slug}`} className="flex-1 text-sm">{row.name}</Label>
    <span className="text-xs text-muted-foreground">{coverageText(row.covered)}</span>
    <Button type="button" size="sm" variant="ghost" aria-label={`Mark ${row.name} unknown`} onClick={() => change(row.slug, null)}>Unknown</Button>
  </div>)}</div>;
}
