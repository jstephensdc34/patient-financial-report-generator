import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { normalizeTemplateName, type PlanTemplate, type PlanTemplateItem } from '@/lib/planTemplates';

const KEY = ['treatment_plan_templates'];

export const usePlanTemplates = () =>
  useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('treatment_plan_templates')
        .select('id, name, weeks, visits_per_week, procedures:treatment_plan_template_procedures(procedure_id, visit_count, sort_order)')
        .order('name')
        .order('id');
      if (error) throw error;
      return (data || []).map((t) => ({
        ...t,
        weeks: Number(t.weeks),
        visits_per_week: Number(t.visits_per_week),
        procedures: [...(t.procedures || [])].sort((a, b) => a.sort_order - b.sort_order),
      })) as PlanTemplate[];
    },
  });

export interface SavePlanTemplateInput {
  name: string;
  weeks: number;
  visits_per_week: number;
  items: PlanTemplateItem[];
}

/** Saving under an existing name replaces that template. */
export const useSavePlanTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SavePlanTemplateInput) => {
      const name = input.name.trim();
      const { data: all, error: listErr } = await supabase.from('treatment_plan_templates').select('id, name');
      if (listErr) throw listErr;
      const existing = (all || []).find((t) => normalizeTemplateName(t.name) === normalizeTemplateName(name));

      let templateId: string;
      if (existing) {
        templateId = existing.id;
        const { error } = await supabase
          .from('treatment_plan_templates')
          .update({ name, weeks: input.weeks, visits_per_week: input.visits_per_week })
          .eq('id', templateId);
        if (error) throw error;
        const { error: delErr } = await supabase
          .from('treatment_plan_template_procedures')
          .delete()
          .eq('template_id', templateId);
        if (delErr) throw delErr;
      } else {
        const { data, error } = await supabase
          .from('treatment_plan_templates')
          .insert({ name, weeks: input.weeks, visits_per_week: input.visits_per_week })
          .select('id')
          .single();
        if (error) throw error;
        templateId = data.id;
      }

      if (input.items.length > 0) {
        const { error } = await supabase
          .from('treatment_plan_template_procedures')
          .insert(input.items.map((it) => ({ ...it, template_id: templateId })));
        if (error) throw error;
      }
      return { id: templateId, replaced: !!existing };
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
};

export const useDeletePlanTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('treatment_plan_templates').delete().eq('id', id);
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
};
