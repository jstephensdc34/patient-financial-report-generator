export interface PlanTemplateItem {
  procedure_id: string;
  visit_count: number;
  sort_order: number;
}

export interface PlanTemplate {
  id: string;
  name: string;
  weeks: number;
  visits_per_week: number;
  procedures: PlanTemplateItem[];
}

export const TEMPLATE_NAME_MAX = 80;

export const normalizeTemplateName = (name: string) => name.trim().toLowerCase();

/** Every checked procedure is saved with its visit count, in the order shown. */
export const buildTemplateItems = (
  selected: Record<string, number>,
  orderedProcedureIds: string[],
): PlanTemplateItem[] =>
  orderedProcedureIds
    .filter((id) => selected[id] !== undefined)
    .map((procedure_id, idx) => ({
      procedure_id,
      visit_count: Math.max(0, Math.round(selected[procedure_id])),
      sort_order: idx,
    }));

/**
 * Loading a template replaces the plan duration and checked procedures.
 * Procedures the current insurance's fee schedule does not offer are skipped and counted.
 */
export const applyPlanTemplate = (template: PlanTemplate, availableProcedureIds: string[]) => {
  const available = new Set(availableProcedureIds);
  const selected: Record<string, number> = {};
  let skipped = 0;
  for (const item of template.procedures) {
    if (available.has(item.procedure_id)) selected[item.procedure_id] = item.visit_count;
    else skipped += 1;
  }
  return {
    weeks: Number(template.weeks) || 0,
    visitsPerWeek: Number(template.visits_per_week) || 0,
    selected,
    skipped,
  };
};
