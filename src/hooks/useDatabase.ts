import { legacyDefaults, legacySnapshot, snapshotValues } from '@/lib/coveredServices';
import type { CoveredServiceSnapshot } from '@/types';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { Procedure, InsuranceCompany, Disclosure, FeeSchedule, FeeScheduleItem, VerificationForm, CoveredServices } from '@/types';
import { useStaffApproval } from '@/hooks/useStaffAccess';

// Database types mapping
interface DbProcedure {
  id: string;
  name: string;
  cpt_code: string;
  baseline_cost: number;
  created_at: string;
  updated_at: string;
}

interface DbInsuranceCompany {
  default_covered_services: CoveredServices | null;
  id: string;
  name: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
  default_covered_exams: boolean | null;
  default_covered_xrays: boolean | null;
  default_covered_therapies: boolean | null;
  default_covered_massage: boolean | null;
  default_covered_spinal_adjustment: boolean | null;
  default_covered_extraspinal_adjustment: boolean | null;
  default_covered_acupuncture: boolean | null;
}

interface DbFeeSchedule {
  id: string;
  insurance_company_id: string;
  procedure_id: string;
  is_covered: boolean;
  fee_amount: number | null;
  created_at: string;
  updated_at: string;
}

interface DbDisclosure {
  id: string;
  title: string;
  content: string;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

interface DbVerification {
  covered_services_snapshot: CoveredServiceSnapshot[] | null;
  id: string;
  patient_name: string;
  verification_date: string;
  insurance_company_id: string | null;
  individual_deductible_total: number | null;
  individual_deductible_remaining: number | null;
  family_deductible_total: number | null;
  family_deductible_remaining: number | null;
  coinsurance_percentage: number | null;
  copay_amount: number | null;
  individual_oop_max_total: number | null;
  individual_oop_max_remaining: number | null;
  family_oop_max_total: number | null;
  family_oop_max_remaining: number | null;
  visit_limitations: string | null;
  max_dollar_coverage: string | null;
  coverage_period: string | null;
  additional_comments: string | null;
  selected_disclosure_ids: string[] | null;
  created_at: string;
  updated_at: string;
  // Acupuncture fields
  acupuncture_deductible_total: number | null;
  acupuncture_deductible_remaining: number | null;
  acupuncture_coinsurance_percentage: number | null;
  acupuncture_copay_amount: number | null;
  acupuncture_oop_max_total: number | null;
  acupuncture_oop_max_remaining: number | null;
  acupuncture_visit_limitations: string | null;
  acupuncture_max_dollar_coverage: string | null;
  acupuncture_coverage_period: string | null;
  // Covered services fields
  covered_exams: boolean | null;
  covered_xrays: boolean | null;
  covered_therapies: boolean | null;
  covered_massage: boolean | null;
  covered_spinal_adjustment: boolean | null;
  covered_extraspinal_adjustment: boolean | null;
  covered_acupuncture: boolean | null;
}

// Transform functions
const toProcedure = (db: DbProcedure): Procedure => ({
  id: db.id,
  name: db.name,
  code: db.cpt_code,
  baselineCost: Number(db.baseline_cost),
});

const toInsuranceCompany = (db: DbInsuranceCompany): InsuranceCompany => ({
  id: db.id,
  name: db.name,
  phone: db.phone || undefined,
  defaultCoveredServices: db.default_covered_services ?? legacyDefaults({
    exams: db.default_covered_exams, xrays: db.default_covered_xrays,
    therapies: db.default_covered_therapies, massage: db.default_covered_massage,
    spinalAdjustment: db.default_covered_spinal_adjustment,
    extraspinalAdjustment: db.default_covered_extraspinal_adjustment, acupuncture: db.default_covered_acupuncture,
  }),
});

const toDisclosure = (db: DbDisclosure): Disclosure => ({
  id: db.id,
  title: db.title,
  content: db.content,
  isActive: db.is_active,
  isDefault: db.is_default,
});

const toVerification = (db: DbVerification): VerificationForm => ({
  id: db.id,
  patientName: db.patient_name,
  date: db.verification_date,
  insuranceCompanyId: db.insurance_company_id || '',
  individualDeductible: {
    total: db.individual_deductible_total || 0,
    remaining: db.individual_deductible_remaining ?? null,
  },
  familyDeductible: {
    total: db.family_deductible_total || 0,
    remaining: db.family_deductible_remaining ?? null,
  },
  coInsurance: db.coinsurance_percentage || 0,
  copay: db.copay_amount || 0,
  individualOOPMax: {
    total: db.individual_oop_max_total || 0,
    remaining: db.individual_oop_max_remaining || 0,
  },
  familyOOPMax: {
    total: db.family_oop_max_total || 0,
    remaining: db.family_oop_max_remaining || 0,
  },
  visitLimit: db.visit_limitations ? parseInt(db.visit_limitations) : undefined,
  maxDollarCoverage: db.max_dollar_coverage ? parseFloat(db.max_dollar_coverage) : undefined,
  coveragePeriod: (db.coverage_period as 'day' | 'year') || 'year',
  additionalComments: db.additional_comments || '',
  selectedDisclosures: db.selected_disclosure_ids || [],
  acupuncture: (db.acupuncture_deductible_total !== null || db.acupuncture_deductible_remaining !== null || db.acupuncture_coinsurance_percentage !== null || db.acupuncture_copay_amount !== null || db.acupuncture_visit_limitations !== null) ? {
    deductible: {
      total: db.acupuncture_deductible_total || 0,
      remaining: db.acupuncture_deductible_remaining ?? null,
    },
    coInsurance: db.acupuncture_coinsurance_percentage ?? undefined,
    copay: db.acupuncture_copay_amount ?? undefined,
    visitLimit: db.acupuncture_visit_limitations ? parseInt(db.acupuncture_visit_limitations) : undefined,
  } : undefined,
  coveredServices: snapshotValues(db.covered_services_snapshot ?? legacySnapshot({
    exams: db.covered_exams, xrays: db.covered_xrays, therapies: db.covered_therapies,
    massage: db.covered_massage, spinalAdjustment: db.covered_spinal_adjustment,
    extraspinalAdjustment: db.covered_extraspinal_adjustment, acupuncture: db.covered_acupuncture,
  })),
  coveredServicesSnapshot: db.covered_services_snapshot ?? legacySnapshot({
    exams: db.covered_exams, xrays: db.covered_xrays, therapies: db.covered_therapies,
    massage: db.covered_massage, spinalAdjustment: db.covered_spinal_adjustment,
    extraspinalAdjustment: db.covered_extraspinal_adjustment, acupuncture: db.covered_acupuncture,
  }),
});

// Procedures hooks
export const useProcedures = () => {
  return useQuery({
    queryKey: ['procedures'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('procedures')
        .select('*')
        .order('name');
      if (error) throw error;
      return (data as DbProcedure[]).map(toProcedure);
    },
  });
};

export const useAddProcedure = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (procedure: Omit<Procedure, 'id'>) => {
      const { data, error } = await supabase
        .from('procedures')
        .insert({
          name: procedure.name,
          cpt_code: procedure.code,
          baseline_cost: procedure.baselineCost,
        })
        .select()
        .single();
      if (error) throw error;
      return toProcedure(data as DbProcedure);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['procedures'] }),
  });
};

export const useUpdateProcedure = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...procedure }: Partial<Procedure> & { id: string }) => {
      const updates: Record<string, unknown> = {};
      if (procedure.name !== undefined) updates.name = procedure.name;
      if (procedure.code !== undefined) updates.cpt_code = procedure.code;
      if (procedure.baselineCost !== undefined) updates.baseline_cost = procedure.baselineCost;
      
      const { error } = await supabase
        .from('procedures')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['procedures'] }),
  });
};

export const useDeleteProcedure = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('procedures').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['procedures'] }),
  });
};

// Insurance Companies hooks
export const useInsuranceCompanies = () => {
  return useQuery({
    queryKey: ['insuranceCompanies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('insurance_companies')
        .select('*')
        .order('name');
      if (error) throw error;
      return (data as DbInsuranceCompany[]).map(toInsuranceCompany);
    },
  });
};

export const useAddInsuranceCompany = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (company: Omit<InsuranceCompany, 'id'>) => {
      const { data, error } = await supabase
        .from('insurance_companies')
        .insert({
          default_covered_services: company.defaultCoveredServices ?? {},
          name: company.name,
          phone: company.phone || null,
          default_covered_exams: company.defaultCoveredServices?.exams ?? null,
          default_covered_xrays: company.defaultCoveredServices?.xrays ?? null,
          default_covered_therapies: company.defaultCoveredServices?.therapies ?? null,
          default_covered_massage: company.defaultCoveredServices?.massage ?? null,
          default_covered_spinal_adjustment: company.defaultCoveredServices?.spinalAdjustment ?? null,
          default_covered_extraspinal_adjustment: company.defaultCoveredServices?.extraspinalAdjustment ?? null,
          default_covered_acupuncture: company.defaultCoveredServices?.acupuncture ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return toInsuranceCompany(data as DbInsuranceCompany);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insuranceCompanies'] }),
  });
};

export const useUpdateInsuranceCompany = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...company }: Partial<InsuranceCompany> & { id: string }) => {
      const updates: Record<string, unknown> = {};
      if (company.name !== undefined) updates.name = company.name;
      if (company.phone !== undefined) updates.phone = company.phone || null;
      if (company.defaultCoveredServices !== undefined) {
        updates.default_covered_services = company.defaultCoveredServices;
        updates.default_covered_exams = company.defaultCoveredServices?.exams ?? null;
        updates.default_covered_xrays = company.defaultCoveredServices?.xrays ?? null;
        updates.default_covered_therapies = company.defaultCoveredServices?.therapies ?? null;
        updates.default_covered_massage = company.defaultCoveredServices?.massage ?? null;
        updates.default_covered_spinal_adjustment = company.defaultCoveredServices?.spinalAdjustment ?? null;
        updates.default_covered_extraspinal_adjustment = company.defaultCoveredServices?.extraspinalAdjustment ?? null;
        updates.default_covered_acupuncture = company.defaultCoveredServices?.acupuncture ?? null;
      }
      
      const { error } = await supabase
        .from('insurance_companies')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insuranceCompanies'] }),
  });
};

export const useDeleteInsuranceCompany = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('insurance_companies').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insuranceCompanies'] }),
  });
};

// Fee Schedules hooks
export const useFeeSchedules = () => {
  return useQuery({
    queryKey: ['feeSchedules'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_schedules')
        .select('*');
      if (error) throw error;
      
      // Group by insurance company
      const grouped = (data as DbFeeSchedule[]).reduce((acc, fs) => {
        if (!acc[fs.insurance_company_id]) {
          acc[fs.insurance_company_id] = {
            insuranceId: fs.insurance_company_id,
            items: [],
          };
        }
        acc[fs.insurance_company_id].items.push({
          procedureId: fs.procedure_id,
          covered: fs.is_covered,
          feeAmount: fs.fee_amount || 0,
        });
        return acc;
      }, {} as Record<string, FeeSchedule>);
      
      return Object.values(grouped);
    },
  });
};

export const useSaveFeeSchedule = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (schedule: FeeSchedule) => {
      // Delete existing schedules for this insurance company
      await supabase
        .from('fee_schedules')
        .delete()
        .eq('insurance_company_id', schedule.insuranceId);
      
      // Insert new schedules
      const inserts = schedule.items.map((item) => ({
        insurance_company_id: schedule.insuranceId,
        procedure_id: item.procedureId,
        is_covered: item.covered,
        fee_amount: item.feeAmount || null,
      }));
      
      const { error } = await supabase.from('fee_schedules').insert(inserts);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['feeSchedules'] }),
  });
};

// Disclosures hooks
export const useDisclosures = () => {
  const { isApproved, isLoading: approvalLoading } = useStaffApproval();
  const query = useQuery({
    queryKey: ['disclosures'],
    enabled: isApproved,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('disclosures')
        .select('*')
        .order('title');
      if (error) throw error;
      return (data as DbDisclosure[]).map(toDisclosure);
    },
  });
  return { ...query, data: isApproved ? query.data : undefined, isLoading: approvalLoading || query.isLoading };
};

export const useAddDisclosure = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (disclosure: Omit<Disclosure, 'id'>) => {
      const { data, error } = await supabase
        .from('disclosures')
        .insert({
          title: disclosure.title,
          content: disclosure.content,
          is_active: disclosure.isActive,
          is_default: disclosure.isDefault,
        })
        .select()
        .single();
      if (error) throw error;
      return toDisclosure(data as DbDisclosure);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['disclosures'] }),
  });
};

export const useUpdateDisclosure = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...disclosure }: Partial<Disclosure> & { id: string }) => {
      const updates: Record<string, unknown> = {};
      if (disclosure.title !== undefined) updates.title = disclosure.title;
      if (disclosure.content !== undefined) updates.content = disclosure.content;
      if (disclosure.isActive !== undefined) updates.is_active = disclosure.isActive;
      if (disclosure.isDefault !== undefined) updates.is_default = disclosure.isDefault;
      
      const { error } = await supabase
        .from('disclosures')
        .update(updates)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['disclosures'] }),
  });
};

export const useDeleteDisclosure = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('disclosures').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['disclosures'] }),
  });
};

// Verifications hooks
export const useVerifications = () => {
  return useQuery({
    queryKey: ['verifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('verifications')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data as unknown as DbVerification[]).map(toVerification);
    },
  });
};

export const useVerification = (id: string) => {
  return useQuery({
    queryKey: ['verification', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('verifications')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return toVerification(data as unknown as DbVerification);
    },
    enabled: !!id,
  });
};

export const useAddVerification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (verification: Omit<VerificationForm, 'id'>) => {
      // Get the current user's ID for RLS compliance
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('You must be logged in to create a verification');
      
      const { data, error } = await supabase
        .from('verifications')
        .insert({
          user_id: user.id,
          patient_name: verification.patientName,
          verification_date: verification.date,
          insurance_company_id: verification.insuranceCompanyId || null,
          individual_deductible_total: verification.individualDeductible.total,
          individual_deductible_remaining: verification.individualDeductible.remaining,
          family_deductible_total: verification.familyDeductible.total,
          family_deductible_remaining: verification.familyDeductible.remaining,
          coinsurance_percentage: verification.coInsurance,
          copay_amount: verification.copay,
          individual_oop_max_total: verification.individualOOPMax.total,
          individual_oop_max_remaining: verification.individualOOPMax.remaining,
          family_oop_max_total: verification.familyOOPMax.total,
          family_oop_max_remaining: verification.familyOOPMax.remaining,
          visit_limitations: verification.visitLimit?.toString() || null,
          max_dollar_coverage: verification.maxDollarCoverage?.toString() || null,
          coverage_period: verification.coveragePeriod || 'year',
          additional_comments: verification.additionalComments || null,
          selected_disclosure_ids: verification.selectedDisclosures,
          // Acupuncture fields
          acupuncture_deductible_total: verification.acupuncture?.deductible.total || null,
          acupuncture_deductible_remaining: verification.acupuncture?.deductible.remaining ?? null,
          acupuncture_coinsurance_percentage: verification.acupuncture?.coInsurance ?? null,
          acupuncture_copay_amount: verification.acupuncture?.copay ?? null,
          acupuncture_visit_limitations: verification.acupuncture?.visitLimit?.toString() || null,
          covered_services_snapshot: (verification.coveredServicesSnapshot ?? legacySnapshot(verification.coveredServices)) as unknown as Json,
          // Covered services fields
          covered_exams: verification.coveredServices?.exams ?? null,
          covered_xrays: verification.coveredServices?.xrays ?? null,
          covered_therapies: verification.coveredServices?.therapies ?? null,
          covered_massage: verification.coveredServices?.massage ?? null,
          covered_spinal_adjustment: verification.coveredServices?.spinalAdjustment ?? null,
          covered_extraspinal_adjustment: verification.coveredServices?.extraspinalAdjustment ?? null,
          covered_acupuncture: verification.coveredServices?.acupuncture ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return toVerification(data as unknown as DbVerification);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['verifications'] }),
  });
};

export const useUpdateVerification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...verification }: VerificationForm) => {
      const { data, error } = await supabase
        .from('verifications')
        .update({
          patient_name: verification.patientName,
          verification_date: verification.date,
          insurance_company_id: verification.insuranceCompanyId || null,
          individual_deductible_total: verification.individualDeductible.total,
          individual_deductible_remaining: verification.individualDeductible.remaining,
          family_deductible_total: verification.familyDeductible.total,
          family_deductible_remaining: verification.familyDeductible.remaining,
          coinsurance_percentage: verification.coInsurance,
          copay_amount: verification.copay,
          individual_oop_max_total: verification.individualOOPMax.total,
          individual_oop_max_remaining: verification.individualOOPMax.remaining,
          family_oop_max_total: verification.familyOOPMax.total,
          family_oop_max_remaining: verification.familyOOPMax.remaining,
          visit_limitations: verification.visitLimit?.toString() || null,
          max_dollar_coverage: verification.maxDollarCoverage?.toString() || null,
          coverage_period: verification.coveragePeriod || 'year',
          additional_comments: verification.additionalComments || null,
          selected_disclosure_ids: verification.selectedDisclosures,
          // Acupuncture fields
          acupuncture_deductible_total: verification.acupuncture?.deductible.total || null,
          acupuncture_deductible_remaining: verification.acupuncture?.deductible.remaining ?? null,
          acupuncture_coinsurance_percentage: verification.acupuncture?.coInsurance ?? null,
          acupuncture_copay_amount: verification.acupuncture?.copay ?? null,
          acupuncture_visit_limitations: verification.acupuncture?.visitLimit?.toString() || null,
          covered_services_snapshot: (verification.coveredServicesSnapshot ?? legacySnapshot(verification.coveredServices)) as unknown as Json,
          // Covered services fields
          covered_exams: verification.coveredServices?.exams ?? null,
          covered_xrays: verification.coveredServices?.xrays ?? null,
          covered_therapies: verification.coveredServices?.therapies ?? null,
          covered_massage: verification.coveredServices?.massage ?? null,
          covered_spinal_adjustment: verification.coveredServices?.spinalAdjustment ?? null,
          covered_extraspinal_adjustment: verification.coveredServices?.extraspinalAdjustment ?? null,
          covered_acupuncture: verification.coveredServices?.acupuncture ?? null,
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return toVerification(data as unknown as DbVerification);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['verifications'] });
      queryClient.invalidateQueries({ queryKey: ['verification', variables.id] });
    },
  });
};

export const useDeleteVerification = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('verifications').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['verifications'] }),
  });
};
