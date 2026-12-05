import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useInsuranceCompanies, useProcedures, useFeeSchedules, useSaveFeeSchedule } from '@/hooks/useDatabase';
import { useToast } from '@/hooks/use-toast';
import type { FeeSchedule, FeeScheduleItem } from '@/types';
import { Save, CheckCircle, XCircle } from 'lucide-react';

const FeeScheduleAdmin = () => {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const { data: insuranceCompanies = [], isLoading: loadingInsurance } = useInsuranceCompanies();
  const { data: procedures = [], isLoading: loadingProcedures } = useProcedures();
  const { data: feeSchedules = [], isLoading: loadingSchedules } = useFeeSchedules();
  const saveFeeSchedule = useSaveFeeSchedule();
  
  const [selectedInsurance, setSelectedInsurance] = useState<string>('');
  const [items, setItems] = useState<FeeScheduleItem[]>([]);

  const isLoading = loadingInsurance || loadingProcedures || loadingSchedules;

  // Auto-select insurance from URL parameter
  useEffect(() => {
    const insuranceId = searchParams.get('insurance');
    if (insuranceId && insuranceCompanies.some(c => c.id === insuranceId)) {
      setSelectedInsurance(insuranceId);
    }
  }, [searchParams, insuranceCompanies]);

  useEffect(() => {
    if (selectedInsurance && procedures.length > 0) {
      const currentSchedule = feeSchedules.find((fs) => fs.insuranceId === selectedInsurance);
      setItems(
        procedures.map((p) => {
          const existing = currentSchedule?.items.find((i) => i.procedureId === p.id);
          return existing || { procedureId: p.id, covered: false, feeAmount: 0 };
        })
      );
    }
  }, [selectedInsurance, procedures, feeSchedules]);

  const handleInsuranceChange = (insuranceId: string) => {
    setSelectedInsurance(insuranceId);
  };

  const updateItem = (procedureId: string, updates: Partial<FeeScheduleItem>) => {
    setItems((prev) =>
      prev.map((item) =>
        item.procedureId === procedureId ? { ...item, ...updates } : item
      )
    );
  };

  const handleSave = async () => {
    if (!selectedInsurance) {
      toast({
        title: 'Select Insurance',
        description: 'Please select an insurance company first.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const schedule: FeeSchedule = {
        insuranceId: selectedInsurance,
        items,
      };
      await saveFeeSchedule.mutateAsync(schedule);
      toast({ title: 'Fee Schedule Saved' });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save fee schedule.',
        variant: 'destructive',
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <AppLayout>
      <PageHeader 
        title="Fee Schedules" 
        description="Configure coverage and fees for each insurance company"
      >
        <Button onClick={handleSave} disabled={!selectedInsurance || saveFeeSchedule.isPending} className="gap-2">
          <Save className="w-4 h-4" />
          Save Schedule
        </Button>
      </PageHeader>

      <Card className="mb-6 animate-fade-in">
        <CardHeader>
          <CardTitle className="font-display">Select Insurance Company</CardTitle>
          <CardDescription>Choose an insurance company to configure their fee schedule</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-w-md">
            <Label htmlFor="insurance">Insurance Company</Label>
            {loadingInsurance ? (
              <Skeleton className="h-10 w-full mt-2" />
            ) : (
              <Select value={selectedInsurance} onValueChange={handleInsuranceChange}>
                <SelectTrigger id="insurance" className="mt-2">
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

      {selectedInsurance && (
        <Card className="animate-slide-up">
          <CardHeader>
            <CardTitle className="font-display">
              Fee Schedule for {insuranceCompanies.find((c) => c.id === selectedInsurance)?.name}
            </CardTitle>
            <CardDescription>
              Toggle coverage and set fee amounts for each procedure
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {procedures.map((procedure) => {
                  const item = items.find((i) => i.procedureId === procedure.id);
                  return (
                    <div
                      key={procedure.id}
                      className="flex items-center justify-between p-4 rounded-lg bg-secondary"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          {item?.covered ? (
                            <CheckCircle className="w-5 h-5 text-success" />
                          ) : (
                            <XCircle className="w-5 h-5 text-muted-foreground" />
                          )}
                          <div>
                            <p className="font-medium">{procedure.name}</p>
                            <p className="text-sm text-muted-foreground">
                              Code: {procedure.code} • Baseline: {formatCurrency(procedure.baselineCost)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`covered-${procedure.id}`} className="text-sm">
                            Covered
                          </Label>
                          <Switch
                            id={`covered-${procedure.id}`}
                            checked={item?.covered || false}
                            onCheckedChange={(checked) =>
                              updateItem(procedure.id, { covered: checked })
                            }
                          />
                        </div>

                        <div className="w-32">
                          <Input
                            type="number"
                            placeholder="Fee amount"
                            value={item?.feeAmount || ''}
                            onChange={(e) =>
                              updateItem(procedure.id, {
                                feeAmount: parseFloat(e.target.value) || 0,
                              })
                            }
                            disabled={!item?.covered}
                            className="text-right"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                {procedures.length === 0 && (
                  <p className="text-center py-8 text-muted-foreground">
                    No procedures available. Add procedures first.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </AppLayout>
  );
};

export default FeeScheduleAdmin;
