import type { VerificationForm, FeeSchedule, Procedure } from '@/types';

export interface PlanItem {
  procedureId: string;
  visitCount: number;
}

export interface ProcedureEstimateRow {
  procedureId: string;
  procedureName: string;
  cptCode: string;
  visitCount: number;
  feePerVisit: number;
  totalBilled: number;
  insurancePays: number;
  patientPays: number;
  patientToDeductible: number;
  patientCoinsurance: number;
  patientCopays: number;
  patientSelfPay: number;
  isCovered: boolean;
  visitsOverLimit: number;
  notes: string[];
}

export interface EstimateSummary {
  totalBilled: number;
  insurancePays: number;
  patientPays: number;
  patientToDeductible: number;
  patientCoinsurance: number;
  patientCopays: number;
  patientSelfPay: number;
}

export interface EstimateResult {
  rows: ProcedureEstimateRow[];
  summary: EstimateSummary;
}

const round = (n: number) => Math.round(n * 100) / 100;

export const getRemainingDeductibleAmount = (d?: { total?: number; remaining?: number | null }) => {
  if (d?.remaining !== undefined && d.remaining !== null) return d.remaining;
  return d?.total || 0;
};

export function calculateEstimate(
  verification: VerificationForm,
  feeSchedule: FeeSchedule | undefined,
  procedures: Procedure[],
  planItems: PlanItem[]
): EstimateResult {
  // Mutable running totals applied across all procedures in order.
  // Use `remaining` when present, including an explicit 0 when the deductible is met.
  // Only fall back to `total` when no remaining amount exists on the record.
  // Consider both individual and family deductibles — use whichever is greater
  // (some plans only have a family deductible filled in).
  const indDed = getRemainingDeductibleAmount(verification.individualDeductible);
  const famDed = getRemainingDeductibleAmount(verification.familyDeductible);
  let deductibleRemaining = Math.max(0, indDed, famDed);
  const coinsurancePatientPct = (verification.coInsurance || 0) / 100; // patient share
  const copay = verification.copay || 0;
  const visitLimit = verification.visitLimit && verification.visitLimit > 0 ? verification.visitLimit : null;
  const maxDollar = verification.maxDollarCoverage && verification.maxDollarCoverage > 0 ? verification.maxDollarCoverage : null;
  let insuranceDollarsUsed = 0;


  const rows: ProcedureEstimateRow[] = planItems
    .filter((item) => item.visitCount > 0)
    .map((item) => {
      const procedure = procedures.find((p) => p.id === item.procedureId);
      const fsItem = feeSchedule?.items.find((i) => i.procedureId === item.procedureId);
      const isCovered = !!fsItem?.covered;
      const feePerVisit = isCovered
        ? Number(fsItem?.feeAmount || 0)
        : Number(procedure?.baselineCost || 0);

      return {
        procedureId: item.procedureId,
        procedureName: procedure?.name || 'Unknown',
        cptCode: procedure?.code || '',
        visitCount: item.visitCount,
        feePerVisit,
        totalBilled: 0,
        insurancePays: 0,
        patientPays: 0,
        patientToDeductible: 0,
        patientCoinsurance: 0,
        patientCopays: 0,
        patientSelfPay: 0,
        isCovered,
        visitsOverLimit: 0,
        notes: [],
      };
    });

  // Visit selectors represent the first N visits for each procedure. Process
  // all services on one visit together before advancing to the next visit.
  const totalVisits = Math.max(0, ...rows.map((row) => row.visitCount));
  for (let v = 0; v < totalVisits; v++) {
    let copayRemaining = copay;
    for (const row of rows) {
        if (v >= row.visitCount) continue;
        const billed = row.feePerVisit;
        row.totalBilled += billed;

        const overVisitLimit = visitLimit !== null && v >= visitLimit;
        if (overVisitLimit) row.visitsOverLimit += 1;

        if (!row.isCovered || overVisitLimit) {
          // Self-pay
          row.patientSelfPay += billed;
          row.patientPays += billed;
        } else {
          // Apply deductible first
          let remainingForVisit = billed;
          const toDeductible = Math.min(deductibleRemaining, remainingForVisit);
          if (toDeductible > 0) {
            row.patientToDeductible += toDeductible;
            row.patientPays += toDeductible;
            deductibleRemaining -= toDeductible;
            remainingForVisit -= toDeductible;
          }

          // After deductible: co-insurance
          let insuranceShare = 0;
          if (remainingForVisit > 0) {
            const patientCoins = remainingForVisit * coinsurancePatientPct;
            insuranceShare = remainingForVisit - patientCoins;
            row.patientCoinsurance += patientCoins;
            row.patientPays += patientCoins;
          }

          // Share a single copay across the covered services on this visit.
          // Cap allocations at the insurance balance so costs stay balanced.
          if (copayRemaining > 0 && insuranceShare > 0) {
            const appliedCopay = Math.min(copayRemaining, insuranceShare);
            row.patientCopays += appliedCopay;
            row.patientPays += appliedCopay;
            insuranceShare -= appliedCopay;
            copayRemaining -= appliedCopay;
          }

          // Honor max dollar coverage
          if (maxDollar !== null) {
            const remainingMax = Math.max(0, maxDollar - insuranceDollarsUsed);
            if (insuranceShare > remainingMax) {
              const overage = insuranceShare - remainingMax;
              insuranceShare = remainingMax;
              row.patientSelfPay += overage;
              row.patientPays += overage;
              if (!row.notes.includes('Max coverage reached'))
                row.notes.push('Max coverage reached');
            }
          }

          row.insurancePays += insuranceShare;
          insuranceDollarsUsed += insuranceShare;
        }

    }
  }

  for (const row of rows) {
      if (row.visitsOverLimit > 0) {
        row.notes.push(`${row.visitsOverLimit} visit(s) exceed plan visit limit — billed as self-pay`);
      }

      // Round
      row.totalBilled = round(row.totalBilled);
      row.insurancePays = round(row.insurancePays);
      row.patientPays = round(row.patientPays);
      row.patientToDeductible = round(row.patientToDeductible);
      row.patientCoinsurance = round(row.patientCoinsurance);
      row.patientCopays = round(row.patientCopays);
      row.patientSelfPay = round(row.patientSelfPay);

  }

  const summary: EstimateSummary = rows.reduce(
    (acc, r) => ({
      totalBilled: round(acc.totalBilled + r.totalBilled),
      insurancePays: round(acc.insurancePays + r.insurancePays),
      patientPays: round(acc.patientPays + r.patientPays),
      patientToDeductible: round(acc.patientToDeductible + r.patientToDeductible),
      patientCoinsurance: round(acc.patientCoinsurance + r.patientCoinsurance),
      patientCopays: round(acc.patientCopays + r.patientCopays),
      patientSelfPay: round(acc.patientSelfPay + r.patientSelfPay),
    }),
    {
      totalBilled: 0,
      insurancePays: 0,
      patientPays: 0,
      patientToDeductible: 0,
      patientCoinsurance: 0,
      patientCopays: 0,
      patientSelfPay: 0,
    }
  );

  return { rows, summary };
}

export const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
