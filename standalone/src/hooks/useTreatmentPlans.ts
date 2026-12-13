import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface TreatmentPlanProcedure {
  id: string;
  treatment_plan_id: string;
  procedure_id: string;
  visit_count: number;
  sort_order: number;
}

export interface TreatmentPlan {
  id: string;
  verification_id: string;
  user_id: string;
  weeks: number;
  visits_per_week: number;
  total_visits: number;
  notes: string | null;
  is_good_faith_estimate?: boolean;
  include_payment_options?: boolean;
  pay_in_full_discount_percent?: number;
  installment_count?: number;
  created_at: string;
  updated_at: string;
  procedures?: TreatmentPlanProcedure[];
}

export const useTreatmentPlansForVerification = (verificationId: string) => {
  return useQuery({
    queryKey: ['treatment_plans', verificationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('treatment_plans')
        .select('*, procedures:treatment_plan_procedures(*)')
        .eq('verification_id', verificationId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as TreatmentPlan[];
    },
    enabled: !!verificationId,
  });
};

export const useTreatmentPlan = (planId: string) => {
  return useQuery({
    queryKey: ['treatment_plan', planId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('treatment_plans')
        .select('*, procedures:treatment_plan_procedures(*)')
        .eq('id', planId)
        .maybeSingle();
      if (error) throw error;
      return data as TreatmentPlan | null;
    },
    enabled: !!planId,
  });
};

export interface SavePlanInput {
  verification_id: string;
  weeks: number;
  visits_per_week: number;
  total_visits: number;
  notes?: string | null;
  items: { procedure_id: string; visit_count: number; sort_order: number }[];
}

export const useSaveTreatmentPlan = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SavePlanInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: plan, error: planErr } = await supabase
        .from('treatment_plans')
        .insert({
          verification_id: input.verification_id,
          user_id: user.id,
          weeks: input.weeks,
          visits_per_week: input.visits_per_week,
          total_visits: input.total_visits,
          notes: input.notes ?? null,
        })
        .select()
        .single();
      if (planErr) throw planErr;

      if (input.items.length > 0) {
        const inserts = input.items.map((it) => ({
          treatment_plan_id: plan.id,
          procedure_id: it.procedure_id,
          visit_count: it.visit_count,
          sort_order: it.sort_order,
        }));
        const { error: procErr } = await supabase
          .from('treatment_plan_procedures')
          .insert(inserts);
        if (procErr) throw procErr;
      }

      return plan as TreatmentPlan;
    },
    onSuccess: (plan) => {
      qc.invalidateQueries({ queryKey: ['treatment_plans', plan.verification_id] });
    },
  });
};

export const useDeleteTreatmentPlan = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; verification_id: string }) => {
      const { error } = await supabase.from('treatment_plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['treatment_plans', vars.verification_id] });
    },
  });
};

export interface PlanEstimateOptions {
  is_good_faith_estimate?: boolean;
  include_payment_options?: boolean;
  pay_in_full_discount_percent?: number;
  installment_count?: number;
}

export const useUpdatePlanEstimateOptions = (planId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (changes: PlanEstimateOptions) => {
      const { error } = await supabase.from('treatment_plans').update(changes).eq('id', planId);
      if (error) throw error;
    },
    onMutate: async (changes) => {
      await qc.cancelQueries({ queryKey: ['treatment_plan', planId] });
      qc.setQueryData(['treatment_plan', planId], (old: TreatmentPlan | null | undefined) => (old ? { ...old, ...changes } : old));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['treatment_plan', planId] });
      qc.invalidateQueries({ queryKey: ['treatment_plans'] });
    },
  });
};
