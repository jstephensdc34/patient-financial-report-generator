import { PracticeBrand } from '@/components/PracticeBrand';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getGfeDisclaimer, getPatientLabels } from '@/lib/practiceSettings';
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
import { useTreatmentPlan, useUpdatePlanEstimateOptions } from '@/hooks/useTreatmentPlans';
import { calculateEstimate, calculatePaymentOptions, formatCurrency, getRemainingDeductibleAmount, type PlanItem } from '@/lib/estimateCalculator';

const EmbeddedLayout = ({ children }: { children: ReactNode }) => <>{children}</>;

interface TreatmentPlanEstimateProps {
  embedded?: boolean;
  planId?: string;
}

const TreatmentPlanEstimate = ({ embedded = false, planId: planIdProp }: TreatmentPlanEstimateProps) => {
  const { id, planId: routePlanId } = useParams<{ id: string; planId: string }>();
  const planId = planIdProp || routePlanId;
  const { isLoading: brandingLoading, settings } = usePracticeSettings();
  const reportRef = useRef<HTMLDivElement>(null);

  const { data: verification, isLoading: vLoading } = useVerification(id || '');
  const { data: insuranceCompanies = [], isLoading: insuranceLoading } = useInsuranceCompanies();
  const { data: procedures = [], isLoading: proceduresLoading } = useProcedures();
  const { data: feeSchedules = [], isLoading: feesLoading } = useFeeSchedules();
  const { data: plan, isLoading: pLoading } = useTreatmentPlan(planId || '');
  const updateOptions = useUpdatePlanEstimateOptions(planId || '');
  const Layout = embedded ? EmbeddedLayout : AppLayout;
  const isGfe = !!plan?.is_good_faith_estimate;
  const showPayment = !!plan?.include_payment_options;
  const [discountInput, setDiscountInput] = useState('10');
  const [monthsInput, setMonthsInput] = useState('3');
  useEffect(() => {
    if (!plan) return;
    setDiscountInput(String(plan.pay_in_full_discount_percent ?? 10));
    setMonthsInput(String(plan.installment_count ?? 3));
  }, [plan?.id, plan?.pay_in_full_discount_percent, plan?.installment_count]);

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
    return calculateEstimate(verification, feeSchedule, procedures, planItems, { goodFaithEstimate: isGfe });
  }, [verification, feeSchedule, procedures, planItems, isGfe]);

  if (vLoading || pLoading) {
    return (
      <Layout>
        <Skeleton className="h-[600px] w-full" />
      </Layout>
    );
  }

  if (!verification || !plan) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Plan not found</p>
          <Link to={`/verification/${id}/output`}><Button>Back</Button></Link>
        </div>
      </Layout>
    );
  }

  const handlePrint = () => window.print();
  const payment = calculatePaymentOptions(
    estimate?.summary.patientPays || 0,
    plan.pay_in_full_discount_percent ?? 10,
    plan.installment_count ?? 3,
  );
  const commitDiscount = () => {
    const value = Math.min(100, Math.max(0, Number(discountInput) || 0));
    setDiscountInput(String(value));
    if (value !== plan.pay_in_full_discount_percent) updateOptions.mutate({ pay_in_full_discount_percent: value });
  };
  const commitMonths = () => {
    const value = Math.min(24, Math.max(1, Math.round(Number(monthsInput) || 1)));
    setMonthsInput(String(value));
    if (value !== plan.installment_count) updateOptions.mutate({ installment_count: value });
  };
  const hasOverages = estimate?.rows.some((r) => r.visitsOverLimit > 0);
  const remainingDeductible = Math.max(
    getRemainingDeductibleAmount(verification.individualDeductible),
    getRemainingDeductibleAmount(verification.familyDeductible)
  );

  return (
    <Layout>
      {!embedded && (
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
          <Link to={`/verification/${id}/treatment-plan/estimate/${plan.id}/print`}>
            <Button variant="outline" className="gap-2">
              <Printer className="w-4 h-4" />
              Print with Verification
            </Button>
          </Link>
          <ShareReportButton verificationId={verification.id} planId={plan.id} reportRef={reportRef} disabled={brandingLoading || insuranceLoading || proceduresLoading || feesLoading} />
        </PageHeader>
        <div className="max-w-4xl mx-auto mb-4 flex flex-wrap items-center gap-x-8 gap-y-3 rounded-lg border border-border bg-muted/40 p-4">
          <div className="flex items-center gap-3">
            <Switch id="gfe-toggle" checked={isGfe} onCheckedChange={(v) => updateOptions.mutate({ is_good_faith_estimate: v })} />
            <Label htmlFor="gfe-toggle">Good Faith Estimate (Self-Pay / Uninsured)</Label>
          </div>
          <div className="flex items-center gap-3">
            <Switch id="payment-toggle" checked={showPayment} onCheckedChange={(v) => updateOptions.mutate({ include_payment_options: v })} />
            <Label htmlFor="payment-toggle">Include Payment Options</Label>
          </div>
          {showPayment && (
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="discount-input" className="whitespace-nowrap">Pay-in-full discount %</Label>
                <Input id="discount-input" type="number" min={0} max={100} className="w-20" value={discountInput} onChange={(e) => setDiscountInput(e.target.value)} onBlur={commitDiscount} />
              </div>
              <div className="flex items-center gap-2">
                <Label htmlFor="months-input" className="whitespace-nowrap">Monthly installments</Label>
                <Input id="months-input" type="number" min={1} max={24} className="w-20" value={monthsInput} onChange={(e) => setMonthsInput(e.target.value)} onBlur={commitMonths} />
              </div>
            </div>
          )}
        </div>
        </div>
      )}

      <div ref={reportRef} className="bg-card rounded-xl border border-border p-4 sm:p-8 max-w-4xl mx-auto shadow-card print:shadow-none print:border-none print:p-0 space-y-6">
        <div className="border-b border-border pb-4">
          <PracticeBrand compact contact className="mb-3" />
          <h1 className="text-3xl font-bold">{isGfe ? 'Good Faith Estimate of Expected Charges' : 'Treatment Cost Estimate'}</h1>
          <p className="text-muted-foreground mt-1">Prepared for {verification.patientName}</p>
          {isGfe && <p className="text-sm text-muted-foreground mt-1">Prepared under the No Surprises Act for uninsured or self-pay care.</p>}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">{getPatientLabels(settings).short}</p>
            <p className="font-semibold">{verification.patientName}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Insurance</p>
            <p className="font-semibold">{isGfe ? 'NA (Self-pay)' : insurance?.name || 'NA'}</p>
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
                  <TableCell className="text-right">{isGfe ? 'NA' : formatCurrency(r.insurancePays)}</TableCell>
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

        <section className="bg-muted/40 rounded-lg p-5 space-y-3 break-inside-avoid">
          <h2 className="text-xl font-bold">Estimate Summary</h2>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="text-muted-foreground">Total Billed</div>
            <div className="text-right font-medium">{formatCurrency(estimate?.summary.totalBilled || 0)}</div>

            <div className="text-muted-foreground">Estimated Insurance Portion</div>
            <div className="text-right font-medium">{isGfe ? 'NA' : formatCurrency(estimate?.summary.insurancePays || 0)}</div>

            <div className="border-t border-border pt-2 font-semibold">Estimated Patient Responsibility</div>
            <div className="border-t border-border pt-2 text-right text-lg font-bold text-primary">
              {formatCurrency(estimate?.summary.patientPays || 0)}
            </div>
          </div>

          {!isGfe && <div className="pt-3 mt-3 border-t border-border">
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
          </div>}
        </section>

        {showPayment && (estimate?.summary.patientPays || 0) > 0 && (
          <section className="break-inside-avoid">
            <h2 className="text-xl font-bold mb-3">Payment Options</h2>
            <div className="grid sm:grid-cols-2 print:grid-cols-2 gap-4">
              <div className="rounded-lg border-2 border-primary p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">Option A: Pay in Full &amp; Save</h3>
                  {payment.discountPercent > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">Save {payment.discountPercent}%</span>}
                </div>
                <p className="text-3xl font-bold text-primary">{formatCurrency(payment.payInFullTotal)}</p>
                <p className="text-sm text-muted-foreground">
                  {payment.savings > 0 ? <>You save {formatCurrency(payment.savings)} when paid at the start of care.</> : 'One payment at the start of care.'}
                </p>
              </div>
              <div className="rounded-lg border border-border p-5 space-y-2">
                <h3 className="font-semibold">Option B: Monthly Payment Plan</h3>
                <p className="text-3xl font-bold">{formatCurrency(payment.monthlyPayment)}<span className="text-base font-medium text-muted-foreground"> / month</span></p>
                <p className="text-sm text-muted-foreground">Flexible, interest-free budgeting over {payment.installments} month{payment.installments === 1 ? '' : 's'} ({formatCurrency(estimate?.summary.patientPays || 0)} total).</p>
              </div>
            </div>
          </section>
        )}

        {isGfe ? (
        <section className="text-xs text-muted-foreground border-t border-border pt-4 break-inside-avoid space-y-2">
          <p className="font-semibold text-foreground">Good Faith Estimate Disclaimer</p>
          <p className="whitespace-pre-line">{getGfeDisclaimer(settings)}</p>
          <p>
            Questions or disputes: contact {settings.practice_name}
            {settings.phone ? ` at ${settings.phone}` : ''}{settings.contact_email ? ` or ${settings.contact_email}` : ''}
            {settings.address ? `, ${settings.address}` : ''}.
          </p>
          <p className="italic">Estimate prepared {new Date().toLocaleDateString('en-US')} for {verification.patientName}. All services are priced at our self-pay rate.</p>
        </section>
        ) : (
        <section className="text-xs text-muted-foreground border-t border-border pt-4 break-inside-avoid">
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
        )}
      </div>
    </Layout>
  );
};

export default TreatmentPlanEstimate;
