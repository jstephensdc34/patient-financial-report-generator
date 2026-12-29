import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyPlanTemplate, buildTemplateItems } from './planTemplates';

test('a template saves every checked procedure with its visit count', () => {
  const items = buildTemplateItems({ b: 12, a: 4, c: 0 }, ['a', 'b', 'c', 'd']);
  assert.deepEqual(items, [
    { procedure_id: 'a', visit_count: 4, sort_order: 0 },
    { procedure_id: 'b', visit_count: 12, sort_order: 1 },
    { procedure_id: 'c', visit_count: 0, sort_order: 2 },
  ]);
});

test('loading a template restores plan duration and checked procedures', () => {
  const result = applyPlanTemplate(
    { id: 't', name: 'Acute', weeks: 4, visits_per_week: 3, procedures: [
      { procedure_id: 'a', visit_count: 12, sort_order: 0 },
      { procedure_id: 'b', visit_count: 1, sort_order: 1 },
    ] },
    ['a', 'b', 'z'],
  );
  assert.deepEqual(result, { weeks: 4, visitsPerWeek: 3, selected: { a: 12, b: 1 }, skipped: 0 });
});

test('procedures missing from this insurance fee schedule are skipped and counted', () => {
  const result = applyPlanTemplate(
    { id: 't', name: 'Acute', weeks: 6, visits_per_week: 2, procedures: [
      { procedure_id: 'a', visit_count: 12, sort_order: 0 },
      { procedure_id: 'gone', visit_count: 12, sort_order: 1 },
    ] },
    ['a'],
  );
  assert.deepEqual(result.selected, { a: 12 });
  assert.equal(result.skipped, 1);
});
