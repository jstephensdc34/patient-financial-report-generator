import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverageText, editableSnapshot, legacyDefaults, legacySnapshot, makeServiceSnapshot, serviceSlug, snapshotValues } from './coveredServices';
import type { ServiceCatalogItem } from '../types';
const catalog: ServiceCatalogItem[] = [
  { id: '1', slug: 'adjustments', name: 'Adjustments', sort_order: 0, is_active: true, created_at: '' },
  { id: '2', slug: 'laser', name: 'Laser Therapy', sort_order: 1, is_active: false, created_at: '' },
];
test('new VOBs use only active services and the selected payer’s defaults', () => {
  assert.deepEqual(makeServiceSnapshot(catalog, { adjustments: true, laser: true }), [{ slug: 'adjustments', name: 'Adjustments', covered: true }]);
  assert.equal(makeServiceSnapshot(catalog, { adjustments: false })[0].covered, false);
});
test('legacy records and payer defaults preserve yes/no and Unknown', () => {
  assert.equal(legacyDefaults({ spinalAdjustment: true }).adjustments, true);
  const rows = legacySnapshot({ acupuncture: null, spinalAdjustment: false });
  assert.equal(rows.find(row => row.slug === 'acupuncture')?.covered, null);
  assert.equal(snapshotValues(rows).spinalAdjustment, false);
  assert.equal(coverageText(null), 'Unknown');
});
test('historical labels, order and answers survive rename, hide and delete', () => {
  const saved = [{ slug: 'laser', name: 'Old Laser Name', covered: true }, { slug: 'deleted', name: 'Deleted Service', covered: null }];
  assert.deepEqual(editableSnapshot(saved, catalog), [...saved, { slug: 'adjustments', name: 'Adjustments', covered: null }]);
  assert.equal(saved.length, 2);
});
test('reopening an edit form never renames existing items from the live catalog', () => {
  const saved = [{ slug: 'adjustments', name: 'Original Name', covered: false }];
  assert.deepEqual(editableSnapshot(saved, catalog), saved);
});
test('custom service names yield valid stable slug bases', () => {
  assert.equal(serviceSlug('Pelvic Floor Therapy'), 'pelvic_floor_therapy');
  assert.equal(serviceSlug('123 Laser'), 'service_123_laser');
});
