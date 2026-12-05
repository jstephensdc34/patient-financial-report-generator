import { useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useInsuranceCompanies, useAddInsuranceCompany, useUpdateInsuranceCompany, useDeleteInsuranceCompany } from '@/hooks/useDatabase';
import { useToast } from '@/hooks/use-toast';
import type { InsuranceCompany, CoveredServices } from '@/types';
import { Plus, Pencil, Trash2, Building2, Phone, DollarSign, ClipboardCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SERVICE_CATEGORIES = [
  { key: 'exams', label: 'Exams' },
  { key: 'xrays', label: 'X-Rays' },
  { key: 'therapies', label: 'Therapies' },
  { key: 'massage', label: 'Massage' },
  { key: 'spinalAdjustment', label: 'Spinal Adjustment' },
  { key: 'extraspinalAdjustment', label: 'Extra-spinal Adjustments' },
  { key: 'acupuncture', label: 'Acupuncture' },
] as const;

const InsuranceAdmin = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { data: insuranceCompanies = [], isLoading } = useInsuranceCompanies();
  const addInsuranceCompany = useAddInsuranceCompany();
  const updateInsuranceCompany = useUpdateInsuranceCompany();
  const deleteInsuranceCompany = useDeleteInsuranceCompany();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<InsuranceCompany | null>(null);
  const [form, setForm] = useState<{ name: string; phone: string; defaultCoveredServices: CoveredServices }>({ 
    name: '', 
    phone: '',
    defaultCoveredServices: {}
  });

  const resetForm = () => {
    setForm({ name: '', phone: '', defaultCoveredServices: {} });
    setEditingCompany(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.name) {
      toast({
        title: 'Missing Information',
        description: 'Please enter the company name.',
        variant: 'destructive',
      });
      return;
    }

    try {
      if (editingCompany) {
        await updateInsuranceCompany.mutateAsync({
          id: editingCompany.id,
          name: form.name,
          phone: form.phone || undefined,
          defaultCoveredServices: form.defaultCoveredServices,
        });
        toast({ title: 'Insurance Company Updated' });
      } else {
        await addInsuranceCompany.mutateAsync({
          name: form.name,
          phone: form.phone || undefined,
          defaultCoveredServices: form.defaultCoveredServices,
        });
        toast({ title: 'Insurance Company Added' });
      }
      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save insurance company.',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (company: InsuranceCompany) => {
    setEditingCompany(company);
    setForm({
      name: company.name,
      phone: company.phone || '',
      defaultCoveredServices: company.defaultCoveredServices || {},
    });
    setIsDialogOpen(true);
  };

  const handleCoveredServiceChange = (key: keyof CoveredServices, value: boolean | null) => {
    setForm(prev => ({
      ...prev,
      defaultCoveredServices: {
        ...prev.defaultCoveredServices,
        [key]: value,
      }
    }));
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteInsuranceCompany.mutateAsync(id);
      toast({ title: 'Insurance Company Deleted' });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete insurance company.',
        variant: 'destructive',
      });
    }
  };

  return (
    <AppLayout>
      <PageHeader 
        title="Insurance Companies" 
        description="Manage insurance providers for your practice"
      >
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Insurance Company
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display">
                {editingCompany ? 'Edit Insurance Company' : 'Add New Insurance Company'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Company Name</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Blue Cross Blue Shield"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number (optional)</Label>
                  <Input
                    id="phone"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="e.g., 1-800-555-0100"
                  />
                </div>
              </div>

              {/* Default Covered Services */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-primary" />
                  <Label className="font-medium">Default Covered Services</Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  Set default coverage values that will pre-populate when this insurance is selected.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SERVICE_CATEGORIES.map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border">
                      <Label className="font-medium text-sm">{label}</Label>
                      <RadioGroup
                        value={form.defaultCoveredServices[key] === true ? 'yes' : form.defaultCoveredServices[key] === false ? 'no' : ''}
                        onValueChange={(value) => {
                          if (value === 'yes') handleCoveredServiceChange(key, true);
                          else if (value === 'no') handleCoveredServiceChange(key, false);
                        }}
                        className="flex gap-3"
                      >
                        <div className="flex items-center gap-1.5">
                          <RadioGroupItem value="yes" id={`${key}-yes`} className="h-4 w-4" />
                          <Label htmlFor={`${key}-yes`} className="text-sm font-normal cursor-pointer">
                            Yes
                          </Label>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <RadioGroupItem value="no" id={`${key}-no`} className="h-4 w-4" />
                          <Label htmlFor={`${key}-no`} className="text-sm font-normal cursor-pointer">
                            No
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addInsuranceCompany.isPending || updateInsuranceCompany.isPending}>
                  {editingCompany ? 'Update' : 'Add'} Company
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="font-display">All Insurance Companies</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {insuranceCompanies.map((company) => (
                <div
                  key={company.id}
                  className="p-4 rounded-lg bg-secondary hover:bg-muted transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => navigate(`/admin/fee-schedules?insurance=${company.id}`)}
                        title="Edit Fee Schedule"
                      >
                        <DollarSign className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(company)} title="Edit Company">
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(company.id)} title="Delete">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <p className="font-medium mb-1">{company.name}</p>
                  {company.phone && (
                    <p className="text-sm text-muted-foreground flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {company.phone}
                    </p>
                  )}
                </div>
              ))}
              {insuranceCompanies.length === 0 && (
                <p className="col-span-full text-center py-8 text-muted-foreground">
                  No insurance companies added yet. Click "Add Insurance Company" to get started.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
};

export default InsuranceAdmin;
