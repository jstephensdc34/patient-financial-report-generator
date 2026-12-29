import { PracticeBrand } from '@/components/PracticeBrand';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { getPublicAppOrigin, getPatientLabels } from '@/lib/practiceSettings';
import { useState, useRef } from 'react';
import type { ReactNode } from 'react';
import { ShareReportButton } from '@/components/ShareReportButton';
import { useParams, Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { useVerification, useInsuranceCompanies, useDisclosures } from '@/hooks/useDatabase';
import { useSignatureStatus } from '@/hooks/useSignatureStatus';
import { CopyEmailDialog } from '@/components/CopyEmailDialog';
import { INSURANCE_DEFINITIONS } from '@/types';
import { Printer, ArrowLeft, CheckCircle, Info, Mail, Clock, Check, Pencil, Link2, Loader2, Calculator } from 'lucide-react';
import { createSigningLink } from '@/lib/patientLinks';
import { captureReportHtml } from '@/lib/reportSnapshot';
import { useToast } from '@/hooks/use-toast';
import { copyText } from '@/lib/clipboard';


const EmbeddedLayout = ({ children }: { children: ReactNode }) => <>{children}</>;

interface BenefitsOutputProps {
  embedded?: boolean;
}

const BenefitsOutput = ({ embedded = false }: BenefitsOutputProps) => {
  const { settings, isLoading: brandingLoading } = usePracticeSettings();
  const publicAppOrigin = getPublicAppOrigin(settings.public_app_url, window.location.origin);
  const { id } = useParams<{ id: string }>();
  const reportRef = useRef<HTMLDivElement>(null);
  const { data: verification, isLoading: loadingVerification } = useVerification(id || '');
  const { data: insuranceCompanies = [], isLoading: insuranceLoading } = useInsuranceCompanies();
  const { data: disclosures = [], isLoading: disclosuresLoading } = useDisclosures();
  const { data: signatureStatus, refetch: refetchSignatureStatus, isLoading: signatureLoading } = useSignatureStatus(id || '');
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);
  const [signingUrl, setSigningUrl] = useState('');
  const { toast } = useToast();
  const Layout = embedded ? EmbeddedLayout : AppLayout;

  const insurance = insuranceCompanies.find((c) => c.id === verification?.insuranceCompanyId);

  if (loadingVerification) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </Layout>
    );
  }

  if (!verification) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Verification not found</p>
          <Link to="/">
            <Button>Return to Dashboard</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const selectedDisclosuresList = disclosures.filter((d) =>
    verification.selectedDisclosures.includes(d.id)
  );

  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return 'NA';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDeductibleOrOOP = (remaining: number | null | undefined, total: number | null | undefined) => {
    if ((total === null || total === undefined || total === 0) && 
        (remaining === null || remaining === undefined || remaining === 0)) {
      return 'NA';
    }
    return `${formatCurrency(remaining)} of ${formatCurrency(total)}`;
  };

  const handlePrint = () => {
    window.print();
  };

  const getSigningUrl = async () => {
    if (signatureStatus?.status === 'signed') {
      toast({
        title: 'Already Signed',
        description: 'This document has already been signed.',
      });
      return null;
    }

    setCreatingLink(true);
    try {
      if (!id || !reportRef.current) throw new Error('Report is not ready.');
      if (signingUrl) return signingUrl;
      const token = await createSigningLink(id, {
        html: await captureReportHtml(reportRef.current),
        clinic: settings,
        disclosures: selectedDisclosuresList.map(({ id, title, content }) => ({ id, title, content })),
      });
      const url = `${publicAppOrigin}/sign/${token}`;
      setSigningUrl(url);
      await refetchSignatureStatus();
      return url;
    } catch (err) {
      console.error('Error creating signing link:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to create signing link',
        variant: 'destructive',
      });
      return null;
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopySigningPage = async () => {
    const url = await getSigningUrl();
    if (!url) return;

    try {
      await copyText(url);
      toast({
        title: 'Signing Page Copied',
        description: 'The signing page URL is ready to paste.',
      });
    } catch (err) {
      toast({
        title: 'Copy Failed',
        description: err instanceof Error ? err.message : 'Unable to copy the signing page URL.',
        variant: 'destructive',
      });
    }
  };

  const handleCopyEmail = async () => {
    const url = await getSigningUrl();
    if (!url) return;

    setSigningUrl(url);
    setEmailDialogOpen(true);
  };

  const applicableTerms = ['Deductible', 'Co-insurance', 'Out-of-Pocket Maximum'];
  if (verification.copay > 0) applicableTerms.push('Copay');

  return (
    <Layout>
      {!embedded && (
        <div className="no-print">
        <PageHeader title="Benefits Verification Form" className="flex-wrap gap-3 [&>div:last-child]:flex-wrap">
          <Link to={`/verification/${id}/edit`}>
            <Button variant="outline" className="gap-2">
              <Pencil className="w-4 h-4" />
              Edit
            </Button>
          </Link>
          <Link to="/verification">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              New Verification
            </Button>
          </Link>
          <Link to={`/verification/${id}/treatment-plan`}>
            <Button variant="outline" className="gap-2">
              <Calculator className="w-4 h-4" />
              Treatment Plan Estimate
            </Button>
          </Link>
          <Button onClick={handlePrint} className="gap-2">
            <Printer className="w-4 h-4" />
            Print Form
          </Button>
          <ShareReportButton verificationId={verification.id} reportRef={reportRef} disabled={brandingLoading || insuranceLoading || disclosuresLoading || signatureLoading} />
          <Button
            onClick={handleCopyEmail}
            variant="outline"
            className="gap-2"
            disabled={creatingLink || brandingLoading || insuranceLoading || disclosuresLoading || signatureLoading || signatureStatus?.status === 'signed'}
          >
            {creatingLink ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
            {signatureStatus?.status === 'signed' ? 'Signed' : 'Copy Email'}
            {signatureStatus && (
              <Badge variant={signatureStatus.status === 'signed' ? 'default' : 'secondary'} className="ml-1">
                {signatureStatus.status === 'signed' ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
              </Badge>
            )}
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleCopySigningPage}
            disabled={creatingLink || brandingLoading || insuranceLoading || disclosuresLoading || signatureLoading || signatureStatus?.status === 'signed'}
          >
            {creatingLink ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Link2 className="w-4 h-4" />
            )}
            {signatureStatus?.status === 'signed' ? 'Signed' : 'Copy Signing Page'}
          </Button>
        </PageHeader>
        
        {verification && signingUrl && (
          <CopyEmailDialog
            open={emailDialogOpen}
            onOpenChange={setEmailDialogOpen}
            patientName={verification.patientName}
            insuranceCompany={insurance?.name || 'NA'}
            verificationDate={verification.date}
            signingUrl={signingUrl}
          />
        )}
        </div>
      )}

      {/* Printable Content - Optimized for single 8.5x11 page */}
      <div ref={reportRef} className="bg-card rounded-xl border border-border p-4 sm:p-6 max-w-4xl mx-auto shadow-card print:shadow-none print:border-none print:p-0 print:max-w-none">
        {/* Header - Compact: patient/insurance left, title/logo right */}
        <div className="flex items-start justify-between gap-4 mb-3 pb-2 border-b border-border">
          <div className="text-sm space-y-0.5">
            <p><span className="text-muted-foreground">{getPatientLabels(settings).short}:</span> <strong>{verification.patientName}</strong></p>
            <p><span className="text-muted-foreground">Date:</span> <strong>{verification.date}</strong></p>
            <p><span className="text-muted-foreground">Insurance:</span> <strong>{insurance?.name || 'NA'}</strong></p>
          </div>
          <div className="text-right">
            <PracticeBrand compact contact className="mb-2 max-w-sm" />
            <h1 className="font-display text-lg font-bold text-foreground leading-tight">
              Insurance Benefits Verification
            </h1>

          </div>
        </div>

        {/* Benefits Summary - Compact Grid */}
        <div className="mb-4">
          <h3 className="font-display font-semibold text-primary text-sm mb-3">Benefits Summary</h3>
          <div className="grid grid-cols-2 gap-3">
            {/* Deductibles */}
            <div className="bg-secondary rounded-lg p-3">
              <h4 className="font-semibold text-xs text-muted-foreground mb-2">Deductibles</h4>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span>Individual:</span>
                  <span className="font-medium">
                    {formatDeductibleOrOOP(verification.individualDeductible.remaining, verification.individualDeductible.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Family:</span>
                  <span className="font-medium">
                    {formatDeductibleOrOOP(verification.familyDeductible.remaining, verification.familyDeductible.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Cost Sharing */}
            <div className="bg-secondary rounded-lg p-3">
              <h4 className="font-semibold text-xs text-muted-foreground mb-2">Cost Sharing</h4>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span>Co-insurance:</span>
                  <span className="font-medium">
                    {verification.coInsurance !== null && verification.coInsurance !== undefined
                      ? `${100 - verification.coInsurance}% / ${verification.coInsurance}%`
                      : 'NA'}
                  </span>
                </div>
                {verification.copay !== null && verification.copay !== undefined && verification.copay > 0 && (
                  <div className="flex justify-between">
                    <span>Copay:</span>
                    <span className="font-medium">{formatCurrency(verification.copay)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Out of Pocket Maximums */}
            <div className="bg-secondary rounded-lg p-3">
              <h4 className="font-semibold text-xs text-muted-foreground mb-2">Out of Pocket Maximums</h4>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span>Individual:</span>
                  <span className="font-medium">
                    {formatDeductibleOrOOP(verification.individualOOPMax.remaining, verification.individualOOPMax.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Family:</span>
                  <span className="font-medium">
                    {formatDeductibleOrOOP(verification.familyOOPMax.remaining, verification.familyOOPMax.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Limitations */}
            <div className="bg-secondary rounded-lg p-3">
              <h4 className="font-semibold text-xs text-muted-foreground mb-2">Limitations</h4>
              <div className="space-y-1.5 text-xs">
                {verification.visitLimit && (
                  <div className="flex justify-between">
                    <span>Visit Limit:</span>
                    <span className="font-medium">{verification.visitLimit} / {verification.coveragePeriod}</span>
                  </div>
                )}
                {verification.maxDollarCoverage && (
                  <div className="flex justify-between">
                    <span>Max Coverage:</span>
                    <span className="font-medium">{formatCurrency(verification.maxDollarCoverage)} / {verification.coveragePeriod}</span>
                  </div>
                )}
                {!verification.visitLimit && !verification.maxDollarCoverage && (
                  <p className="text-muted-foreground">No specific limitations</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Acupuncture Benefits - Compact */}
        {verification.acupuncture && (
          <div className="mb-4">
            <h3 className="font-display font-semibold text-primary text-sm mb-3">Acupuncture Benefits</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-secondary rounded-lg p-3">
                <h4 className="font-semibold text-xs text-muted-foreground mb-2">Deductible & Cost</h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Deductible:</span>
                    <span className="font-medium">
                      {formatDeductibleOrOOP(verification.acupuncture.deductible.remaining, verification.acupuncture.deductible.total)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Co-insurance:</span>
                    <span className="font-medium">
                      {verification.acupuncture.coInsurance !== undefined 
                        ? `${100 - verification.acupuncture.coInsurance}% / ${verification.acupuncture.coInsurance}%`
                        : 'Same as main'}
                    </span>
                  </div>
                  {verification.acupuncture.copay !== undefined && verification.acupuncture.copay > 0 && (
                    <div className="flex justify-between">
                      <span>Copay:</span>
                      <span className="font-medium">{formatCurrency(verification.acupuncture.copay)}</span>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* Covered Services Summary - Compact */}
        {verification.coveredServices && (
          <div className="mb-4">
            <h3 className="font-display font-semibold text-primary text-sm mb-2">Covered Services</h3>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Exams', value: verification.coveredServices.exams },
                { label: 'X-Rays', value: verification.coveredServices.xrays },
                { label: 'Therapies', value: verification.coveredServices.therapies },
                { label: 'Massage', value: verification.coveredServices.massage },
                { label: 'Spinal Adj.', value: verification.coveredServices.spinalAdjustment },
                { label: 'Extra-spinal', value: verification.coveredServices.extraspinalAdjustment },
                { label: 'Acupuncture', value: verification.coveredServices.acupuncture },
              ].map((service) => (
                <div key={service.label} className="flex items-center gap-1 text-xs bg-secondary rounded p-1.5">
                  <span className="text-muted-foreground">{service.label}:</span>
                  <span className={`font-medium ${service.value === true ? 'text-success' : service.value === false ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {service.value === true ? 'Yes' : service.value === false ? 'No' : 'N/A'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {verification.additionalComments && (
          <div className="mb-3 text-xs">
            <h3 className="font-display font-semibold text-primary text-sm mb-1">Additional Notes</h3>
            <p className="text-muted-foreground whitespace-pre-wrap">{verification.additionalComments}</p>
          </div>
        )}

        {/* Disclosures - Compact */}
        {selectedDisclosuresList.length > 0 && (
          <div className="border-t border-border pt-2 mb-3">
            <h3 className="font-display font-semibold text-primary text-sm mb-1">Important Disclosures</h3>
            <div className="text-[11px] leading-snug space-y-1.5">
              {selectedDisclosuresList.map((d) => (
                <div key={d.id}>
                  <span className="font-semibold">{d.title}: </span>
                  <span className="text-muted-foreground">{d.content}</span>
                  {signatureStatus?.status === 'signed' && signatureStatus.disclosureInitials?.[d.id] && (
                    <span className="font-semibold ml-2">Initials: {signatureStatus.disclosureInitials[d.id]}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Signature Section */}
        <div className="pt-4 border-t border-border">
          {signatureStatus?.status === 'signed' && signatureStatus.signatureData ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle className="w-5 h-5" />
                <h3 className="font-display font-semibold">Document Signed Electronically</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Patient Signature</p>
                  <div className="border border-border rounded p-2 bg-card">
                    <img 
                      src={signatureStatus.signatureData} 
                      alt="Patient signature" 
                      className="max-h-12 w-auto"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Signing Details</p>
                  <div className="text-xs space-y-1">
                    <p><span className="text-muted-foreground">Signed on:</span>{' '}
                      <strong>{signatureStatus.signedAt ? new Date(signatureStatus.signedAt).toLocaleString() : 'N/A'}</strong>
                    </p>
                    {signatureStatus.signerIpAddress && (
                      <p><span className="text-muted-foreground">IP Address:</span>{' '}
                        <strong>{signatureStatus.signerIpAddress}</strong>
                      </p>
                    )}
                    {signatureStatus.signerUserAgent && (
                      <p className="text-xs text-muted-foreground truncate" title={signatureStatus.signerUserAgent}>
                        Browser: {signatureStatus.signerUserAgent.substring(0, 60)}...
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-8">
              <div>
                <div className="border-b border-foreground mb-1 h-6"></div>
                <p className="text-xs text-muted-foreground">Patient Signature</p>
              </div>
              <div>
                <div className="border-b border-foreground mb-1 h-6"></div>
                <p className="text-xs text-muted-foreground">Date</p>
              </div>
            </div>
          )}
        </div>

        {/* Understanding Your Benefits - Compact, after signatures */}
        <div className="mt-3 pt-2 border-t border-border">
          <h3 className="font-display font-semibold text-primary text-sm mb-1 flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            Understanding Your Benefits
          </h3>
          <div className="bg-healthcare-teal-light rounded-lg p-2 space-y-0.5 text-[11px] leading-snug">
            {INSURANCE_DEFINITIONS.filter((def) =>
              applicableTerms.some((term) => def.term.includes(term))
            ).map((def) => (
              <div key={def.term}>
                <span className="font-semibold">{def.term}:</span>{' '}
                <span className="text-muted-foreground">{def.definition}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
};


export default BenefitsOutput;
