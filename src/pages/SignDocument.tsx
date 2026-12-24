import { PracticeBrand } from '@/components/PracticeBrand';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { getPatientLabels } from '@/lib/practiceSettings';
import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { SignaturePad } from '@/components/SignaturePad';
import { useToast } from '@/hooks/use-toast';
import { INSURANCE_DEFINITIONS } from '@/types';
import { CheckCircle, AlertTriangle, Clock, XCircle, Info } from 'lucide-react';

interface VerificationData {
  id: string;
  patientName: string;
  date: string;
  insuranceCompany: string;
  insurancePhone?: string;
  individualDeductible: { total: number | null; remaining: number | null };
  familyDeductible: { total: number | null; remaining: number | null };
  coInsurance: number | null;
  copay: number | null;
  individualOOPMax: { total: number | null; remaining: number | null };
  familyOOPMax: { total: number | null; remaining: number | null };
  visitLimit?: string;
  maxDollarCoverage?: string;
  coveragePeriod?: string;
  additionalComments?: string;
  coveredServices?: {
    exams?: boolean | null;
    xrays?: boolean | null;
    therapies?: boolean | null;
    massage?: boolean | null;
    spinalAdjustment?: boolean | null;
    extraspinalAdjustment?: boolean | null;
    acupuncture?: boolean | null;
  };
  acupuncture?: {
    deductible: { total: number | null; remaining: number | null };
    oopMax?: { total: number | null; remaining: number | null };
    coInsurance?: number | null;
    copay?: number | null;
    visitLimit?: string;
    maxDollarCoverage?: string;
    coveragePeriod?: string;
  } | null;
}

interface ServiceItem {
  id: string;
  name: string;
  code: string;
  feeAmount?: number;
  baselineCost?: number;
}

interface Disclosure {
  id: string;
  title: string;
  content: string;
}

interface SigningData {
  verification: VerificationData;
  disclosures: Disclosure[];
  coveredServicesList: ServiceItem[];
  nonCoveredServicesList: ServiceItem[];
  expiresAt: string;
}

const SignDocument = () => {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const { settings: practiceSettings } = usePracticeSettings();
  const [signingData, setSigningData] = useState<SigningData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signatureData, setSignatureData] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [disclosureInitials, setDisclosureInitials] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchVerification = async () => {
      if (!token) {
        setError('Invalid signing link');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-verification-for-signing?token=${token}`,
          {
            method: 'GET',
            headers: {
              'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              'Content-Type': 'application/json',
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to load verification');
        }

        setSigningData(result);
      } catch (err) {
        console.error('Error fetching verification:', err);
        setError(err instanceof Error ? err.message : 'Failed to load verification');
      } finally {
        setLoading(false);
      }
    };

    fetchVerification();
  }, [token]);

  const handleSubmit = async () => {
    if (!signatureData || !agreed || !allDisclosuresInitialed || !token) return;

    setSubmitting(true);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/record-signature`,
        {
          method: 'POST',
          headers: {
            'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            signing_token: token,
            signature_data: signatureData,
            disclosure_initials: disclosureInitials,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to record signature');
      }

      setSubmitted(true);
      toast({
        title: 'Signature Recorded',
        description: 'Your signature has been successfully recorded.',
      });
    } catch (err) {
      console.error('Error recording signature:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to record signature',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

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
    return `${formatCurrency(remaining)} remaining of ${formatCurrency(total)}`;
  };

  const formatPercentage = (value: number | null | undefined) => {
    if (value === null || value === undefined) return 'NA';
    return `${value}%`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-4xl w-full space-y-6">
          <Skeleton className="h-12 w-64 mx-auto" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Unable to Load Document</h1>
          <p className="text-muted-foreground">{error}</p>
          <p className="text-sm text-muted-foreground">
            If you believe this is an error, please contact the office that sent you this link.
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Document Signed Successfully</h1>
          <p className="text-muted-foreground">
            Thank you for signing your benefits verification. A copy will be kept on file for your records.
          </p>
        </div>
      </div>
    );
  }

  if (!signingData) return null;

  const { verification, disclosures, coveredServicesList, nonCoveredServicesList, expiresAt } = signingData;
  const expiresDate = new Date(expiresAt);

  const allDisclosuresInitialed = disclosures.length === 0 || disclosures.every(
    (d) => (disclosureInitials[d.id] || '').trim().length >= 2
  );

  const applicableTerms = ['Deductible', 'Co-insurance', 'Out-of-Pocket Maximum'];
  if (verification.copay && verification.copay > 0) applicableTerms.push('Copay');

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header with Logo */}
        <div className="text-center space-y-4">
          <PracticeBrand contact className="max-w-lg mx-auto text-center [&>div]:justify-center" />
          <h1 className="text-2xl font-bold text-foreground">Insurance Benefits Verification</h1>
          <p className="text-muted-foreground">Please review and sign below</p>
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>Expires: {expiresDate.toLocaleString()}</span>
          </div>
        </div>

        {/* Full Benefits Verification Content */}
        <div className="bg-card rounded-xl border border-border p-8 shadow-sm">
          {/* Patient & Insurance Info */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="font-display font-semibold text-primary mb-3">Patient Information</h3>
              <div className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">{practiceSettings.privacy_mode ? getPatientLabels(practiceSettings).short : 'Name'}:</span> <strong>{verification.patientName}</strong></p>
                <p><span className="text-muted-foreground">Date:</span> <strong>{verification.date}</strong></p>
              </div>
            </div>
            <div>
              <h3 className="font-display font-semibold text-primary mb-3">Insurance Information</h3>
              <div className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">Company:</span> <strong>{verification.insuranceCompany}</strong></p>
                {verification.insurancePhone && (
                  <p><span className="text-muted-foreground">Phone:</span> <strong>{verification.insurancePhone}</strong></p>
                )}
              </div>
            </div>
          </div>

          {/* Benefits Summary */}
          <div className="mb-4">
            <h3 className="font-display font-semibold text-primary mb-2">Benefits Summary</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-secondary rounded-lg p-3">
                <h4 className="font-semibold text-sm text-muted-foreground mb-1">Deductibles</h4>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-sm">
                    <span>Individual:</span>
                    <span className="font-medium">
                      {formatDeductibleOrOOP(verification.individualDeductible.remaining, verification.individualDeductible.total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Family:</span>
                    <span className="font-medium">
                      {formatDeductibleOrOOP(verification.familyDeductible.remaining, verification.familyDeductible.total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-secondary rounded-lg p-3">
                <h4 className="font-semibold text-sm text-muted-foreground mb-1">Cost Sharing</h4>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-sm">
                    <span>Co-insurance (Your Portion):</span>
                    <span className="font-medium">{formatPercentage(verification.coInsurance)}</span>
                  </div>
                  {verification.copay !== null && verification.copay !== undefined && verification.copay > 0 && (
                    <div className="flex justify-between text-sm">
                      <span>Copay:</span>
                      <span className="font-medium">{formatCurrency(verification.copay)}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-secondary rounded-lg p-3">
                <h4 className="font-semibold text-sm text-muted-foreground mb-1">Out of Pocket Maximums</h4>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-sm">
                    <span>Individual:</span>
                    <span className="font-medium">
                      {formatDeductibleOrOOP(verification.individualOOPMax.remaining, verification.individualOOPMax.total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Family:</span>
                    <span className="font-medium">
                      {formatDeductibleOrOOP(verification.familyOOPMax.remaining, verification.familyOOPMax.total)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-secondary rounded-lg p-3">
                <h4 className="font-semibold text-sm text-muted-foreground mb-1">Limitations</h4>
                <div className="space-y-0.5">
                  {verification.visitLimit && (
                    <div className="flex justify-between text-sm">
                      <span>Visit Limit:</span>
                      <span className="font-medium">{verification.visitLimit} visits per {verification.coveragePeriod}</span>
                    </div>
                  )}
                  {verification.maxDollarCoverage && (
                    <div className="flex justify-between text-sm">
                      <span>Max Coverage:</span>
                      <span className="font-medium">{formatCurrency(parseFloat(verification.maxDollarCoverage))} per {verification.coveragePeriod}</span>
                    </div>
                  )}
                  {!verification.visitLimit && !verification.maxDollarCoverage && (
                    <p className="text-sm text-muted-foreground">No specific limitations noted</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Acupuncture Benefits Section */}
          {verification.acupuncture && (
            <div className="mb-4">
              <h3 className="font-display font-semibold text-primary mb-2">Acupuncture Benefits</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary rounded-lg p-3">
                  <h4 className="font-semibold text-sm text-muted-foreground mb-1">Acupuncture Deductible</h4>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-sm">
                      <span>Deductible:</span>
                      <span className="font-medium">
                        {formatDeductibleOrOOP(verification.acupuncture.deductible.remaining, verification.acupuncture.deductible.total)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-secondary rounded-lg p-3">
                  <h4 className="font-semibold text-sm text-muted-foreground mb-1">Acupuncture Cost Sharing</h4>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-sm">
                      <span>Co-insurance (Your Portion):</span>
                      <span className="font-medium">
                        {verification.acupuncture.coInsurance !== undefined 
                          ? formatPercentage(verification.acupuncture.coInsurance) 
                          : 'Same as main'}
                      </span>
                    </div>
                    {verification.acupuncture.copay !== undefined && verification.acupuncture.copay > 0 && (
                      <div className="flex justify-between text-sm">
                        <span>Copay:</span>
                        <span className="font-medium">{formatCurrency(verification.acupuncture.copay)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Insurance Term Definitions */}
          <div className="mb-4">
            <h3 className="font-display font-semibold text-primary mb-2 flex items-center gap-2">
              <Info className="w-5 h-5" />
              Understanding Your Benefits
            </h3>
            <div className="bg-healthcare-teal-light rounded-lg p-3 space-y-0.5">
              {INSURANCE_DEFINITIONS.filter((def) =>
                applicableTerms.some((term) => def.term.includes(term))
              ).map((def) => (
                <div key={def.term} className="text-sm">
                  <span className="font-semibold">{def.term}:</span>{' '}
                  <span className="text-muted-foreground">{def.definition}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Covered Services Summary */}
          {verification.coveredServices && (
            <div className="mb-4">
              <h3 className="font-display font-semibold text-primary mb-2">Insurance Fee Schedule</h3>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Exams', value: verification.coveredServices.exams },
                  { label: 'X-Rays', value: verification.coveredServices.xrays },
                  { label: 'Therapies', value: verification.coveredServices.therapies },
                  { label: 'Massage', value: verification.coveredServices.massage },
                  { label: 'Spinal Adjustment', value: verification.coveredServices.spinalAdjustment },
                  { label: 'Extra-spinal Adj.', value: verification.coveredServices.extraspinalAdjustment },
                  { label: 'Acupuncture', value: verification.coveredServices.acupuncture },
                ].map((service) => (
                  <div key={service.label} className="flex items-center gap-2 text-sm bg-secondary rounded-lg p-2">
                    <span className="text-muted-foreground">{service.label}:</span>
                    <span className={`font-medium ${service.value === true ? 'text-success' : service.value === false ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {service.value === true ? 'Yes' : service.value === false ? 'No' : 'N/A'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Covered & Non-Covered Services Lists */}
          <div className="grid grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="font-display font-semibold text-primary mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-success" />
                Insurance Fee Schedule
              </h3>
              <div className="space-y-2">
                {coveredServicesList.length > 0 ? (
                  coveredServicesList.map((service) => (
                    <div key={service.id} className="flex justify-between items-center text-sm p-3 bg-secondary rounded-lg">
                      <div>
                        <span className="font-medium">{service.name}</span>
                        <span className="text-muted-foreground ml-2">({service.code})</span>
                      </div>
                      <span className="font-medium text-success">
                        {formatCurrency(service.feeAmount || 0)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No fee schedule configured for this insurance</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-display font-semibold text-primary mb-4 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-destructive" />
                Self Pay Fee Schedule
              </h3>
              <div className="space-y-2">
                {nonCoveredServicesList.length > 0 ? (
                  nonCoveredServicesList.map((service) => (
                    <div key={service.id} className="flex justify-between items-center text-sm p-3 bg-secondary rounded-lg">
                      <div>
                        <span className="font-medium">{service.name}</span>
                        <span className="text-muted-foreground ml-2">({service.code})</span>
                      </div>
                      <span className="font-medium text-foreground">
                        {formatCurrency(service.baselineCost || 0)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">All services are covered</p>
                )}
              </div>
            </div>
          </div>

          {/* Additional Comments */}
          {verification.additionalComments && (
            <div className="mb-8">
              <h3 className="font-display font-semibold text-primary mb-3">Additional Notes</h3>
              <div className="bg-secondary rounded-lg p-4">
                <p className="text-sm whitespace-pre-wrap">{verification.additionalComments}</p>
              </div>
            </div>
          )}

          {/* Disclosures */}
          {disclosures.length > 0 && (
            <div className="mb-8 border-t border-border pt-6">
              <h3 className="font-display font-semibold text-primary mb-4">Important Disclosures</h3>
              <p className="text-sm text-muted-foreground mb-4">Please read each disclosure and type your initials to acknowledge.</p>
              <div className="space-y-4">
                {disclosures.map((disclosure) => (
                  <div key={disclosure.id} className="bg-muted/50 rounded-lg p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="font-semibold text-sm mb-2">{disclosure.title}</h4>
                        <p className="text-sm text-muted-foreground leading-relaxed">{disclosure.content}</p>
                      </div>
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <label htmlFor={`initials-${disclosure.id}`} className="text-xs font-medium text-muted-foreground">
                          Initials
                        </label>
                        <input
                          id={`initials-${disclosure.id}`}
                          type="text"
                          maxLength={5}
                          placeholder="AB"
                          value={disclosureInitials[disclosure.id] || ''}
                          onChange={(e) =>
                            setDisclosureInitials((prev) => ({
                              ...prev,
                              [disclosure.id]: e.target.value.toUpperCase(),
                            }))
                          }
                          disabled={submitting}
                          className="w-16 h-9 text-center text-sm font-semibold uppercase rounded-md border border-input bg-background px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Signature Section */}
          <div className="border-t border-border pt-6 space-y-6">
            <SignaturePad 
              onSignatureChange={setSignatureData}
              disabled={submitting}
            />

            <div className="flex items-start space-x-3">
              <Checkbox
                id="agree"
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(checked === true)}
                disabled={submitting}
              />
              <Label htmlFor="agree" className="text-sm leading-relaxed cursor-pointer">
                I acknowledge that I have reviewed the above benefits verification information and understand that this is an estimate only. 
                I agree to be financially responsible for any amounts not covered by my insurance.
              </Label>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={!signatureData || !agreed || !allDisclosuresInitialed || submitting}
              className="w-full"
              size="lg"
            >
              {submitting ? 'Recording Signature...' : 'Sign Document'}
            </Button>
          </div>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          Your signature and the timestamp will be securely recorded for legal compliance.
        </p>
      </div>
    </div>
  );
};

export default SignDocument;
