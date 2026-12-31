export interface Procedure {
  id: string;
  name: string;
  code: string;
  baselineCost: number;
}

export interface InsuranceCompany {
  id: string;
  name: string;
  phone?: string;
  defaultCoveredServices?: CoveredServices;
}

export interface FeeScheduleItem {
  procedureId: string;
  covered: boolean;
  feeAmount: number;
}

export interface FeeSchedule {
  insuranceId: string;
  items: FeeScheduleItem[];
}

export interface Disclosure {
  id: string;
  title: string;
  content: string;
  isActive: boolean;
  isDefault: boolean;
}

export interface DeductibleInfo {
  total: number;
  // null = staff left it blank (fall back to total); 0 = explicitly met
  remaining: number | null;
}

export interface AcupunctureBenefits {
  deductible: DeductibleInfo;
  coInsurance?: number;
  copay?: number;
  visitLimit?: number;
}

export interface ServiceCatalogItem {
  id: string; slug: string; name: string; sort_order: number; is_active: boolean; created_at: string;
}
export interface CoveredServiceSnapshot { slug: string; name: string; covered: boolean | null; }

export interface CoveredServices {
  [slug: string]: boolean | null | undefined;
  exams?: boolean | null;
  xrays?: boolean | null;
  therapies?: boolean | null;
  massage?: boolean | null;
  spinalAdjustment?: boolean | null;
  extraspinalAdjustment?: boolean | null;
  acupuncture?: boolean | null;
}

export interface VerificationForm {
  id: string;
  patientName: string;
  date: string;
  insuranceCompanyId: string;
  individualDeductible: DeductibleInfo;
  familyDeductible: DeductibleInfo;
  coInsurance: number;
  copay: number;
  individualOOPMax: DeductibleInfo;
  familyOOPMax: DeductibleInfo;
  visitLimit?: number;
  maxDollarCoverage?: number;
  coveragePeriod?: 'day' | 'year';
  additionalComments: string;
  selectedDisclosures: string[];
  acupuncture?: AcupunctureBenefits;
  coveredServices?: CoveredServices;
  coveredServicesSnapshot?: CoveredServiceSnapshot[];
}

export interface InsuranceTermDefinition {
  term: string;
  definition: string;
}

export const INSURANCE_DEFINITIONS: InsuranceTermDefinition[] = [
  {
    term: "Deductible",
    definition: "The amount you pay for covered healthcare services before your insurance plan starts to pay."
  },
  {
    term: "Co-insurance",
    definition: "Your share of the costs of a covered healthcare service, calculated as a percentage of the allowed amount for the service."
  },
  {
    term: "Copay",
    definition: "A fixed amount you pay for a covered healthcare service after you've paid your deductible."
  },
  {
    term: "Out-of-Pocket Maximum",
    definition: "The most you have to pay for covered services in a plan year. After you reach this amount, your health plan pays 100% of covered services."
  }
];
