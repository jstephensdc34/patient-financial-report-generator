import type { CoveredServices, CoveredServiceSnapshot, ServiceCatalogItem } from '@/types';

export const LEGACY_SERVICE_KEYS = [
  ['exams', 'exams', 'Exams'], ['xrays', 'xrays', 'X-Rays'],
  ['therapies', 'therapies', 'Therapies'], ['massage', 'massage', 'Massage'],
  ['adjustments', 'spinalAdjustment', 'Spinal Adj.'],
  ['extremity_adjustments', 'extraspinalAdjustment', 'Extra-spinal'],
  ['acupuncture', 'acupuncture', 'Acupuncture'],
] as const;

export function legacySnapshot(values?: CoveredServices): CoveredServiceSnapshot[] {
  return values ? LEGACY_SERVICE_KEYS.map(([slug, key, name]) => ({ slug, name, covered: values[key] ?? null })) : [];
}
export function snapshotValues(rows: CoveredServiceSnapshot[] = []): CoveredServices {
  const values: CoveredServices = Object.fromEntries(rows.map(row => [row.slug, row.covered]));
  for (const [slug, key] of LEGACY_SERVICE_KEYS) {
    const row = rows.find(row => row.slug === slug);
    if (row) values[key] = row.covered;
  }
  return values;
}
export function legacyDefaults(values?: CoveredServices): CoveredServices {
  return snapshotValues(legacySnapshot(values));
}
export function makeServiceSnapshot(catalog: ServiceCatalogItem[], defaults: CoveredServices = {}): CoveredServiceSnapshot[] {
  return catalog.filter(service => service.is_active).map(({ slug, name }) => ({ slug, name, covered: defaults[slug] ?? null }));
}
// Existing rows, including hidden/deleted services, always retain their names, order and answers.
export function editableSnapshot(saved: CoveredServiceSnapshot[], catalog: ServiceCatalogItem[]): CoveredServiceSnapshot[] {
  return [...saved, ...makeServiceSnapshot(catalog).filter(row => !saved.some(old => old.slug === row.slug))];
}
export function serviceSlug(name: string): string {
  const slug = name.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return /^[a-z]/.test(slug) ? slug : `service_${slug || 'custom'}`;
}
export function coverageText(covered: boolean | null): string { return covered === true ? 'Yes' : covered === false ? 'No' : 'Unknown'; }
