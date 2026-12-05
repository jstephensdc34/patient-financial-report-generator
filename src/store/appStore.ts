import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Procedure, InsuranceCompany, FeeSchedule, Disclosure, VerificationForm } from '@/types';

interface AppState {
  procedures: Procedure[];
  insuranceCompanies: InsuranceCompany[];
  feeSchedules: FeeSchedule[];
  disclosures: Disclosure[];
  verifications: VerificationForm[];
  
  // Procedure actions
  addProcedure: (procedure: Procedure) => void;
  updateProcedure: (id: string, procedure: Partial<Procedure>) => void;
  deleteProcedure: (id: string) => void;
  
  // Insurance company actions
  addInsuranceCompany: (company: InsuranceCompany) => void;
  updateInsuranceCompany: (id: string, company: Partial<InsuranceCompany>) => void;
  deleteInsuranceCompany: (id: string) => void;
  
  // Fee schedule actions
  setFeeSchedule: (insuranceId: string, schedule: FeeSchedule) => void;
  
  // Disclosure actions
  addDisclosure: (disclosure: Disclosure) => void;
  updateDisclosure: (id: string, disclosure: Partial<Disclosure>) => void;
  deleteDisclosure: (id: string) => void;
  
  // Verification actions
  addVerification: (verification: VerificationForm) => void;
  updateVerification: (id: string, verification: Partial<VerificationForm>) => void;
  deleteVerification: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      procedures: [
        { id: '1', name: 'Initial Consultation', code: '99201', baselineCost: 150 },
        { id: '2', name: 'Spinal Adjustment', code: '98940', baselineCost: 75 },
        { id: '3', name: 'Therapeutic Exercise', code: '97110', baselineCost: 50 },
        { id: '4', name: 'Manual Therapy', code: '97140', baselineCost: 60 },
        { id: '5', name: 'X-Ray Spine', code: '72040', baselineCost: 200 },
      ],
      insuranceCompanies: [
        { id: '1', name: 'Blue Cross Blue Shield', phone: '1-800-262-2583' },
        { id: '2', name: 'Aetna', phone: '1-800-872-3862' },
        { id: '3', name: 'UnitedHealthcare', phone: '1-800-328-5979' },
      ],
      feeSchedules: [
        {
          insuranceId: '1',
          items: [
            { procedureId: '1', covered: true, feeAmount: 120 },
            { procedureId: '2', covered: true, feeAmount: 55 },
            { procedureId: '3', covered: true, feeAmount: 40 },
            { procedureId: '4', covered: true, feeAmount: 45 },
            { procedureId: '5', covered: true, feeAmount: 150 },
          ]
        },
        {
          insuranceId: '2',
          items: [
            { procedureId: '1', covered: true, feeAmount: 130 },
            { procedureId: '2', covered: true, feeAmount: 60 },
            { procedureId: '3', covered: false, feeAmount: 0 },
            { procedureId: '4', covered: true, feeAmount: 50 },
            { procedureId: '5', covered: true, feeAmount: 160 },
          ]
        }
      ],
      disclosures: [
        {
          id: '1',
          title: 'Benefits Estimate Disclaimer',
          content: 'This is an estimate of your benefits based on information provided by your insurance company. Actual coverage may vary. Final determination of benefits is made at the time of claim submission.',
          isActive: true,
          isDefault: true
        },
        {
          id: '2',
          title: 'Pre-Authorization Notice',
          content: 'Some services may require pre-authorization from your insurance company. Please contact us if you have questions about which services require prior approval.',
          isActive: true,
          isDefault: false
        },
        {
          id: '3',
          title: 'Financial Responsibility',
          content: 'You are responsible for any balance not covered by your insurance, including deductibles, co-insurance, copays, and non-covered services.',
          isActive: true,
          isDefault: true
        }
      ],
      verifications: [],

      addProcedure: (procedure) =>
        set((state) => ({ procedures: [...state.procedures, procedure] })),
      updateProcedure: (id, procedure) =>
        set((state) => ({
          procedures: state.procedures.map((p) =>
            p.id === id ? { ...p, ...procedure } : p
          ),
        })),
      deleteProcedure: (id) =>
        set((state) => ({
          procedures: state.procedures.filter((p) => p.id !== id),
        })),

      addInsuranceCompany: (company) =>
        set((state) => ({ insuranceCompanies: [...state.insuranceCompanies, company] })),
      updateInsuranceCompany: (id, company) =>
        set((state) => ({
          insuranceCompanies: state.insuranceCompanies.map((c) =>
            c.id === id ? { ...c, ...company } : c
          ),
        })),
      deleteInsuranceCompany: (id) =>
        set((state) => ({
          insuranceCompanies: state.insuranceCompanies.filter((c) => c.id !== id),
        })),

      setFeeSchedule: (insuranceId, schedule) =>
        set((state) => {
          const existing = state.feeSchedules.findIndex(
            (fs) => fs.insuranceId === insuranceId
          );
          if (existing >= 0) {
            const updated = [...state.feeSchedules];
            updated[existing] = schedule;
            return { feeSchedules: updated };
          }
          return { feeSchedules: [...state.feeSchedules, schedule] };
        }),

      addDisclosure: (disclosure) =>
        set((state) => ({ disclosures: [...state.disclosures, disclosure] })),
      updateDisclosure: (id, disclosure) =>
        set((state) => ({
          disclosures: state.disclosures.map((d) =>
            d.id === id ? { ...d, ...disclosure } : d
          ),
        })),
      deleteDisclosure: (id) =>
        set((state) => ({
          disclosures: state.disclosures.filter((d) => d.id !== id),
        })),

      addVerification: (verification) =>
        set((state) => ({ verifications: [...state.verifications, verification] })),
      updateVerification: (id, verification) =>
        set((state) => ({
          verifications: state.verifications.map((v) =>
            v.id === id ? { ...v, ...verification } : v
          ),
        })),
      deleteVerification: (id) =>
        set((state) => ({
          verifications: state.verifications.filter((v) => v.id !== id),
        })),
    }),
    {
      name: 'chiro-benefits-storage',
    }
  )
);
