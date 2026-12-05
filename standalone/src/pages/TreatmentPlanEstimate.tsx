import { PracticeBrand } from '@/components/PracticeBrand';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { useMemo, useRef } from 'react';
import { ShareReportButton } from '@/components/ShareReportButton';
import { useParams, Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Printer, ArrowLeft, AlertTriangle } from 'lucide-react';
import {
  useVerification,
  useInsuranceCompanies,
  useProcedures,
  useFeeSchedules,
} from '@/hooks/useDatabase';
import { useTreatmentPlan } from '@/hooks/useTreatmentPlans';
import { calculateEstimate, formatCurrency, getRemainingDeductibleAmount, type PlanItem } from '@/lib/estimateCalculator';

const TreatmentPlanEstimate = () => {
  const { id, planId } = useParams<{ id: string; planId: string }>();
  const { isLoading: brandingLoading } = usePracticeSettings();
  const reportRef = useRef<HTMLDivElement>(null);

  const { data: verification, isLoading: vLoading } = useVerification(id || '');
  const { data: insuranceCompanies = [], isLoading: insuranceLoading } = useInsuranceCompanies();
  const { data: procedures = [], isLoading: proceduresLoading } = useProcedures();
  const { data: feeSchedules = [], isLoading: feesLoading } = useFeeSchedules();
  const { data: plan, isLoading: pLoading } = useTreatmentPlan(planId || '');

  const insurance = insuranceCompanies.find((c) => c.id === verification?.insuranceCompanyId);
  const feeSchedule = feeSchedules.find((fs) => fs.insuranceId === verification?.insuranceCompanyId);

  const planItems: PlanItem[] = useMemo(() => {
    if (!plan?.procedures) return [];
    return [...plan.procedures]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p) => ({ procedureId: p.procedure_id, visitCount: p.visit_count }));
  }, [plan]);

  const estimate = useMemo(() => {
    if (!verification) return null;
    return calculateEstimate(verification, feeSchedule, procedures, planItems);
  }, [verification, feeSchedule, procedures, planItems]);

  if (vLoading || pLoading) {
    return (
      <AppLayout>
        <Skeleton className="h-[600px] w-full" />
      </AppLayout>
    );
  }

  if (!verification || !plan) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Plan not found</p>
          <Link to={`/verification/${id}/output`}><Button>Back</Button></Link>
        </div>
      </AppLayout>
    );
  }

  const handlePrint = () => window.print();
  const hasOverages = estimate?.rows.some((r) => r.visitsOverLimit > 0);
  const remainingDeductible = Math.max(
    getRemainingDeductibleAmount(verification.individualDeductible),
    getRemainingDeductibleAmount(verification.familyDeductible)
  );

  return (
    <AppLayout>
      <div className="no-print">
        <PageHeader title="Treatment Plan Estimate" className="flex-wrap gap-3 [&>div:last-child]:flex-wrap">
          <Link to={`/verification/${id}/treatment-plan`}>
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Edit Plan
            </Button>
          </Link>
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="w-4 h-4" />
            Print Estimate
          </Button>
          <ShareReportButton verificationId={verification.id} planId={plan.id} reportRef={reportRef} disabled={brandingLoading || insuranceLoading || proceduresLoading || feesLoading} />
        </PageHeader>
      </div>

      <div ref={reportRef} className="bg-card rounded-xl border border-border p-4 sm:p-8 max-w-4xl mx-auto shadow-card print:shadow-none print:border-none print:p-0 space-y-6">
        <div className="border-b border-border pb-4">
          <PracticeBrand compact contact className="mb-3" />
          <h1 className="text-3xl font-bold">Treatment Cost Estimate</h1>
          <p className="text-muted-foreground mt-1">Prepared for {verification.patientName}</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Patient</p>
            <p className="font-semibold">{verification.patientName}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Insurance</p>
            <p className="font-semibold">{insurance?.name || '—'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Verified On</p>
            <p className="font-semibold">{verification.date}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Plan</p>
            <p className="font-semibold">{plan.weeks} wks × {plan.visits_per_week}/wk ({plan.total_visits} visits)</p>
          </div>
        </div>

        <section>
          <h2 className="text-xl font-bold mb-3">Per-Procedure Breakdown</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Procedure</TableHead>
                <TableHead>CPT</TableHead>
                <TableHead className="text-right">Visits</TableHead>
                <TableHead className="text-right">Fee/Visit</TableHead>
                <TableHead className="text-right">Total Billed</TableHead>
                <TableHead className="text-right">Insurance Pays</TableHead>
                <TableHead className="text-right">Patient Pays</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {estimate?.rows.map((r) => (
                <TableRow key={r.procedureId}>
                  <TableCell className="font-medium">
                    {r.procedureName}
                    {r.notes.length > 0 && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {r.notes.map((n, i) => <div key={i}>· {n}</div>)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">{r.cptCode}</TableCell>
                  <TableCell className="text-right">{r.visitCount}</TableCell>
                  <TableCell className="text-right">{formatCurrency(r.feePerVisit)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(r.totalBilled)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(r.insurancePays)}</TableCell>
                  <TableCell className="text-right font-semibold">{formatCurrency(r.patientPays)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>

        {hasOverages && (
          <div className="flex items-start gap-2 bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm">
            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5" />
            <p>
              Some planned visits exceed your insurance plan's visit limit. Visits beyond the limit are billed
              as <strong>self-pay</strong> at the contracted rate.
            </p>
          </div>
        )}

        <section className="bg-muted/40 rounded-lg p-5 space-y-3">
          <h2 className="text-xl font-bold">Estimate Summary</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="text-muted-foreground">Total Billed</div>
            <div className="text-right font-medium">{formatCurrency(estimate?.summary.totalBilled || 0)}</div>

            <div className="text-muted-foreground">Estimated Insurance Portion</div>
            <div className="text-right font-medium">{formatCurrency(estimate?.summary.insurancePays || 0)}</div>

            <div className="border-t border-border pt-2 font-semibold">Estimated Patient Responsibility</div>
            <div className="border-t border-border pt-2 text-right text-lg font-bold text-primary">
              {formatCurrency(estimate?.summary.patientPays || 0)}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-border">
            <p className="text-xs text-muted-foreground mb-2">Patient portion breakdown:</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>Toward Deductible</div>
              <div className="text-right">{formatCurrency(estimate?.summary.patientToDeductible || 0)}</div>
              <div>Co-insurance</div>
              <div className="text-right">{formatCurrency(estimate?.summary.patientCoinsurance || 0)}</div>
              <div>Copays</div>
              <div className="text-right">{formatCurrency(estimate?.summary.patientCopays || 0)}</div>
              <div>Self-Pay Services</div>
              <div className="text-right">{formatCurrency(estimate?.summary.patientSelfPay || 0)}</div>
            </div>
          </div>
        </section>

        <section className="text-xs text-muted-foreground border-t border-border pt-4">
          <p className="font-semibold mb-1">How this estimate works:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>For covered services, your remaining deductible ({formatCurrency(remainingDeductible)}) is applied first.</li>
            <li>After your deductible is met, your co-insurance ({verification.coInsurance || 0}% patient share) is applied to the contracted rate.</li>
            {verification.copay > 0 && <li>A single copay of {formatCurrency(verification.copay)} applies per covered visit after the deductible, regardless of how many services are provided.</li>}
            {verification.visitLimit && <li>Plan visit limit: {verification.visitLimit} visits. Visits beyond this are self-pay.</li>}
            <li>Services not covered by your insurance are billed at our self-pay rate.</li>
          </ul>
          <p className="mt-3 italic">
            This is an estimate based on the benefits verified on {verification.date}. Actual costs may vary based on
            claim processing, plan changes, deductible/visits already used elsewhere, or services rendered.
          </p>
        </section>
      </div>
    </AppLayout>
  );
};

export default TreatmentPlanEstimate;
