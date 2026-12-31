import { useCoveredServices } from '@/hooks/useCoveredServices';
import { editableSnapshot, makeServiceSnapshot, snapshotValues } from '@/lib/coveredServices';
import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { useInsuranceCompanies, useDisclosures, useVerification, useUpdateVerification } from '@/hooks/useDatabase';
import { useToast } from '@/hooks/use-toast';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { getPatientLabels } from '@/lib/practiceSettings';
import type { VerificationForm as VerificationFormType, AcupunctureBenefits, CoveredServices } from '@/types';
import { User, DollarSign, Shield, FileText, AlertCircle, Sparkles, ArrowLeft } from 'lucide-react';
import { CoveredServicesSection } from '@/components/CoveredServicesSection';

const EditVerificationPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const catalog = useCoveredServices();
  const [coverageEdited, setCoverageEdited] = useState(false);
  const { settings: practiceSettings } = usePracticeSettings();
  const patientLabels = getPatientLabels(practiceSettings);
  const { data: insuranceCompanies = [], isLoading: loadingInsurance } = useInsuranceCompanies();
  const { data: disclosures = [], isLoading: loadingDisclosures } = useDisclosures();
  const { data: existingVerification, isLoading: loadingVerification } = useVerification(id || '');
  const updateVerification = useUpdateVerification();
  
  const [form, setForm] = useState<Partial<VerificationFormType>>({
    patientName: '',
    date: new Date().toISOString().split('T')[0],
    insuranceCompanyId: '',
    individualDeductible: { total: 0, remaining: null },
    familyDeductible: { total: 0, remaining: null },
    coInsurance: 0,
    copay: 0,
    individualOOPMax: { total: 0, remaining: null },
    familyOOPMax: { total: 0, remaining: null },
    visitLimit: undefined,
    maxDollarCoverage: undefined,
    coveragePeriod: 'year',
    additionalComments: '',
    selectedDisclosures: [],
    acupuncture: undefined,
    coveredServices: undefined,
  });

  const [showAcupuncture, setShowAcupuncture] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  const defaultAcupuncture: AcupunctureBenefits = {
    deductible: { total: 0, remaining: null },
    coInsurance: undefined,
    copay: undefined,
  };

  // Populate form with existing verification data
  useEffect(() => {
    if (existingVerification && !isInitialized) {
      setForm({
        patientName: existingVerification.patientName,
        date: existingVerification.date,
        insuranceCompanyId: existingVerification.insuranceCompanyId,
        individualDeductible: existingVerification.individualDeductible,
        familyDeductible: existingVerification.familyDeductible,
        coInsurance: existingVerification.coInsurance,
        copay: existingVerification.copay,
        individualOOPMax: existingVerification.individualOOPMax,
        familyOOPMax: existingVerification.familyOOPMax,
        visitLimit: existingVerification.visitLimit,
        maxDollarCoverage: existingVerification.maxDollarCoverage,
        coveragePeriod: existingVerification.coveragePeriod,
        additionalComments: existingVerification.additionalComments,
        selectedDisclosures: existingVerification.selectedDisclosures,
        acupuncture: existingVerification.acupuncture,
        coveredServices: existingVerification.coveredServices,
        coveredServicesSnapshot: existingVerification.coveredServicesSnapshot,
      });
      setShowAcupuncture(!!existingVerification.acupuncture);
      setCoverageEdited(true);
      setIsInitialized(true);
    }
  }, [existingVerification, isInitialized]);

  useEffect(() => {
    if (catalog.data && isInitialized) setForm(previous => ({ ...previous, coveredServicesSnapshot: editableSnapshot(previous.coveredServicesSnapshot || [], catalog.data) }));
  }, [catalog.data, isInitialized]);

  const selectPayer = (value: string) => {
    const selected = insuranceCompanies.find(company => company.id === value);
    const replace = !coverageEdited || window.confirm('Replace your edited service coverage with this payer’s defaults? Cancel keeps your selections with the new payer.');
    setForm(previous => ({ ...previous, insuranceCompanyId: value, ...(replace ? { coveredServicesSnapshot: makeServiceSnapshot(catalog.data || [], selected?.defaultCoveredServices) } : {}) }));
    if (replace) setCoverageEdited(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catalog.isLoading || catalog.error) { toast({ title: 'Coverage unavailable', description: 'Please load covered services before saving.', variant: 'destructive' }); return; }
    
    if (!form.patientName || !form.insuranceCompanyId || !id) {
      toast({
        title: 'Missing Information',
        description: `Please fill in ${patientLabels.missing} and select an insurance company.`,
        variant: 'destructive',
      });
      return;
    }

    if (!form.date || !form.individualDeductible || !form.familyDeductible || !form.individualOOPMax || !form.familyOOPMax || form.coInsurance === undefined || form.copay === undefined || !form.selectedDisclosures || form.additionalComments === undefined) return;
    try {
      await updateVerification.mutateAsync({
        id,
        patientName: form.patientName,
        date: form.date,
        insuranceCompanyId: form.insuranceCompanyId,
        individualDeductible: form.individualDeductible,
        familyDeductible: form.familyDeductible,
        coInsurance: form.coInsurance,
        copay: form.copay,
        individualOOPMax: form.individualOOPMax,
        familyOOPMax: form.familyOOPMax,
        visitLimit: form.visitLimit,
        maxDollarCoverage: form.maxDollarCoverage,
        coveragePeriod: form.coveragePeriod,
        additionalComments: form.additionalComments,
        selectedDisclosures: form.selectedDisclosures,
        acupuncture: showAcupuncture ? form.acupuncture : undefined,
        coveredServices: snapshotValues(form.coveredServicesSnapshot),
        coveredServicesSnapshot: form.coveredServicesSnapshot,
      });
      
      toast({
        title: 'Verification Updated',
        description: 'Benefits verification form has been updated.',
      });
      navigate(`/verification/${id}/output`);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update verification.',
        variant: 'destructive',
      });
    }
  };

  const updateDeductible = (
    field: 'individualDeductible' | 'familyDeductible' | 'individualOOPMax' | 'familyOOPMax',
    key: 'total' | 'remaining',
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [key]: key === 'remaining' && value === '' ? null : parseFloat(value) || 0,
      },
    }));
  };

  const updateAcupunctureField = (
    field: 'deductible',
    key: 'total' | 'remaining',
    value: string
  ) => {
    setForm((prev) => ({
      ...prev,
      acupuncture: {
        ...(prev.acupuncture || defaultAcupuncture),
        [field]: {
          ...(prev.acupuncture?.[field] || { total: 0, remaining: null }),
          [key]: key === 'remaining' && value === '' ? null : parseFloat(value) || 0,
        },
      },
    }));
  };

  const updateAcupunctureValue = (field: keyof AcupunctureBenefits, value: unknown) => {
    setForm((prev) => ({
      ...prev,
      acupuncture: {
        ...(prev.acupuncture || defaultAcupuncture),
        [field]: value,
      },
    }));
  };

  const toggleDisclosure = (disclosureId: string) => {
    setForm((prev) => ({
      ...prev,
      selectedDisclosures: prev.selectedDisclosures?.includes(disclosureId)
        ? prev.selectedDisclosures.filter((d) => d !== disclosureId)
        : [...(prev.selectedDisclosures || []), disclosureId],
    }));
  };

  if (loadingVerification) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!existingVerification) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Verification not found</p>
          <Link to="/">
            <Button>Return to Dashboard</Button>
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader 
        title="Edit Benefits Verification" 
        description="Update patient insurance benefit details"
      >
        <Link to={`/verification/${id}/output`}>
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Output
          </Button>
        </Link>
      </PageHeader>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Patient Information */}
        <Card className="animate-fade-in">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="patientName">{patientLabels.field}</Label>
              <Input
                id="patientName"
                value={form.patientName}
                onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                placeholder={patientLabels.placeholder}
                aria-describedby={patientLabels.helper ? 'patientNameHelp' : undefined}
              />
              {patientLabels.helper && <p id="patientNameHelp" className="text-xs text-muted-foreground">{patientLabels.helper}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="insurance">Insurance Company</Label>
              {loadingInsurance ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select
                  value={form.insuranceCompanyId}
                  disabled={catalog.isLoading || !!catalog.error}
                  onValueChange={selectPayer}
                >
                  <SelectTrigger id="insurance">
                    <SelectValue placeholder="Select insurance company" />
                  </SelectTrigger>
                  <SelectContent>
                    {insuranceCompanies.map((company) => (
                      <SelectItem key={company.id} value={company.id}>
                        {company.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Deductibles */}
        <Card className="animate-fade-in" style={{ animationDelay: '50ms' }}>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              Deductibles
            </CardTitle>
            <CardDescription>Enter individual and family deductible amounts</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium text-sm">Individual Deductible</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total</Label>
                  <Input
                    type="number"
                    value={form.individualDeductible?.total || ''}
                    onChange={(e) => updateDeductible('individualDeductible', 'total', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Remaining</Label>
                  <Input
                    type="number"
                    value={form.individualDeductible?.remaining ?? ''}
                    onChange={(e) => updateDeductible('individualDeductible', 'remaining', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-sm">Family Deductible</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total</Label>
                  <Input
                    type="number"
                    value={form.familyDeductible?.total || ''}
                    onChange={(e) => updateDeductible('familyDeductible', 'total', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Remaining</Label>
                  <Input
                    type="number"
                    value={form.familyDeductible?.remaining ?? ''}
                    onChange={(e) => updateDeductible('familyDeductible', 'remaining', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Out of Pocket Maximums */}
        <Card className="animate-fade-in" style={{ animationDelay: '100ms' }}>
          <CardHeader>
            <CardTitle className="font-display">Out of Pocket Maximums</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium text-sm">Individual OOP Max</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total</Label>
                  <Input
                    type="number"
                    value={form.individualOOPMax?.total || ''}
                    onChange={(e) => updateDeductible('individualOOPMax', 'total', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Remaining</Label>
                  <Input
                    type="number"
                    value={form.individualOOPMax?.remaining ?? ''}
                    onChange={(e) => updateDeductible('individualOOPMax', 'remaining', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="font-medium text-sm">Family OOP Max</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Total</Label>
                  <Input
                    type="number"
                    value={form.familyOOPMax?.total || ''}
                    onChange={(e) => updateDeductible('familyOOPMax', 'total', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Remaining</Label>
                  <Input
                    type="number"
                    value={form.familyOOPMax?.remaining ?? ''}
                    onChange={(e) => updateDeductible('familyOOPMax', 'remaining', e.target.value)}
                    placeholder="$0.00"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cost Sharing */}
        <Card className="animate-fade-in" style={{ animationDelay: '150ms' }}>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Cost Sharing
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="coinsurance">Co-insurance (Insurance Portion %)</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="coinsurance"
                  type="number"
                  min="0"
                  max="100"
                  value={form.coInsurance !== undefined ? 100 - form.coInsurance : ''}
                  onChange={(e) => {
                    const insurancePortion = parseFloat(e.target.value) || 0;
                    setForm({ ...form, coInsurance: 100 - insurancePortion });
                  }}
                  placeholder="80"
                  className="flex-1"
                />
                {form.coInsurance !== undefined && form.coInsurance !== null && (
                  <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">
                    {100 - form.coInsurance}% / {form.coInsurance}%
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Enter the insurance percentage. Patient portion ({form.coInsurance || 0}%) is calculated automatically.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="copay">Copay Amount</Label>
              <Input
                id="copay"
                type="number"
                value={form.copay}
                onChange={(e) => setForm({ ...form, copay: parseFloat(e.target.value) || 0 })}
                placeholder="$0.00"
              />
            </div>
          </CardContent>
        </Card>

        {/* Limitations */}
        <Card className="animate-fade-in" style={{ animationDelay: '200ms' }}>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-primary" />
              Limitations
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <Label htmlFor="visits">Visit Limit</Label>
              <Input
                id="visits"
                type="number"
                value={form.visitLimit || ''}
                onChange={(e) => setForm({ ...form, visitLimit: parseInt(e.target.value) || undefined })}
                placeholder="Leave blank if none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxDollar">Max Dollar Coverage</Label>
              <Input
                id="maxDollar"
                type="number"
                value={form.maxDollarCoverage || ''}
                onChange={(e) => setForm({ ...form, maxDollarCoverage: parseFloat(e.target.value) || undefined })}
                placeholder="Leave blank if none"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="period">Coverage Period</Label>
              <Select
                value={form.coveragePeriod}
                onValueChange={(value: 'day' | 'year') => setForm({ ...form, coveragePeriod: value })}
              >
                <SelectTrigger id="period">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="day">Per Day</SelectItem>
                  <SelectItem value="year">Per Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Covered Services */}
        <CoveredServicesSection
          rows={form.coveredServicesSnapshot}
          onChange={(rows) => { setCoverageEdited(true); setForm({ ...form, coveredServicesSnapshot: rows }); }}
          animationDelay="225ms"
        />

        {/* Acupuncture Benefits Section */}
        <Card className="animate-fade-in" style={{ animationDelay: '225ms' }}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-display flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Acupuncture Benefits
              </CardTitle>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="showAcupuncture"
                  checked={showAcupuncture}
                  onCheckedChange={(checked) => {
                    setShowAcupuncture(checked === true);
                    if (checked && !form.acupuncture) {
                      setForm(prev => ({ ...prev, acupuncture: defaultAcupuncture }));
                    }
                  }}
                />
                <Label htmlFor="showAcupuncture" className="cursor-pointer">
                  Include Acupuncture Benefits
                </Label>
              </div>
            </div>
            <CardDescription>Enter separate acupuncture benefit details if applicable</CardDescription>
          </CardHeader>
          {showAcupuncture && (
            <CardContent className="space-y-6">
              {/* Acupuncture Deductible */}
              <div className="space-y-4">
                <h4 className="font-medium text-sm">Acupuncture Deductible</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Total</Label>
                    <Input
                      type="number"
                      value={form.acupuncture?.deductible?.total || ''}
                      onChange={(e) => updateAcupunctureField('deductible', 'total', e.target.value)}
                      placeholder="$0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Remaining</Label>
                    <Input
                      type="number"
                      value={form.acupuncture?.deductible?.remaining ?? ''}
                      onChange={(e) => updateAcupunctureField('deductible', 'remaining', e.target.value)}
                      placeholder="$0.00"
                    />
                  </div>
                </div>
              </div>

              {/* Acupuncture Cost Sharing */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label>Co-insurance (Patient Portion %)</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={form.acupuncture?.coInsurance ?? ''}
                    onChange={(e) => updateAcupunctureValue('coInsurance', parseFloat(e.target.value) || undefined)}
                    placeholder="Leave blank if same as main"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Copay Amount</Label>
                  <Input
                    type="number"
                    value={form.acupuncture?.copay ?? ''}
                    onChange={(e) => updateAcupunctureValue('copay', parseFloat(e.target.value) || undefined)}
                    placeholder="Leave blank if same as main"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Visit Limit</Label>
                  <Input
                    type="number"
                    value={form.acupuncture?.visitLimit ?? ''}
                    onChange={(e) => updateAcupunctureValue('visitLimit', parseInt(e.target.value) || undefined)}
                    placeholder="Leave blank if none"
                  />
                </div>
              </div>

            </CardContent>
          )}
        </Card>

        {/* Additional Comments */}
        <Card className="animate-fade-in" style={{ animationDelay: '250ms' }}>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Additional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="comments">Additional Comments</Label>
              <Textarea
                id="comments"
                value={form.additionalComments}
                onChange={(e) => setForm({ ...form, additionalComments: e.target.value })}
                placeholder="Enter any additional notes or comments..."
                className="min-h-[100px]"
              />
            </div>

            <div className="space-y-3">
              <Label>Disclosures to Include</Label>
              {loadingDisclosures ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {disclosures.filter(d => d.isActive).map((disclosure) => (
                    <div key={disclosure.id} className="flex items-start gap-3 p-4 rounded-lg bg-secondary">
                      <Checkbox
                        id={disclosure.id}
                        checked={form.selectedDisclosures?.includes(disclosure.id)}
                        onCheckedChange={() => toggleDisclosure(disclosure.id)}
                      />
                      <div className="flex-1">
                        <Label htmlFor={disclosure.id} className="font-medium cursor-pointer">
                          {disclosure.title}
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">{disclosure.content}</p>
                      </div>
                    </div>
                  ))}
                  {disclosures.filter(d => d.isActive).length === 0 && (
                    <p className="text-sm text-muted-foreground">No active disclosures available.</p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => navigate(`/verification/${id}/output`)}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateVerification.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </AppLayout>
  );
};

export default EditVerificationPage;
