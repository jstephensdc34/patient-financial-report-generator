import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, FileText, Trash2, Save, FolderOpen } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { usePlanTemplates, useSavePlanTemplate, useDeletePlanTemplate } from '@/hooks/usePlanTemplates';
import { applyPlanTemplate, buildTemplateItems, normalizeTemplateName, TEMPLATE_NAME_MAX } from '@/lib/planTemplates';
import {
  useVerification,
  useInsuranceCompanies,
  useProcedures,
  useFeeSchedules,
} from '@/hooks/useDatabase';
import { useSaveTreatmentPlan, useTreatmentPlansForVerification, useDeleteTreatmentPlan } from '@/hooks/useTreatmentPlans';
import { useToast } from '@/hooks/use-toast';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { getPatientLabels } from '@/lib/practiceSettings';

const TreatmentPlanBuilder = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { settings: practiceSettings } = usePracticeSettings();

  const { data: verification, isLoading } = useVerification(id || '');
  const { data: insuranceCompanies = [] } = useInsuranceCompanies();
  const { data: procedures = [] } = useProcedures();
  const { data: feeSchedules = [] } = useFeeSchedules();
  const { data: savedPlans = [] } = useTreatmentPlansForVerification(id || '');
  const saveMutation = useSaveTreatmentPlan();
  const deleteMutation = useDeleteTreatmentPlan();
  const { data: templates = [] } = usePlanTemplates();
  const saveTemplateMutation = useSavePlanTemplate();
  const deleteTemplateMutation = useDeletePlanTemplate();
  const [templateId, setTemplateId] = useState<string>('');
  const [saveOpen, setSaveOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const selectedTemplate = templates.find((t) => t.id === templateId);

  const insurance = insuranceCompanies.find((c) => c.id === verification?.insuranceCompanyId);
  const feeSchedule = feeSchedules.find((fs) => fs.insuranceId === verification?.insuranceCompanyId);

  const [weeks, setWeeks] = useState<number>(4);
  const [visitsPerWeek, setVisitsPerWeek] = useState<number>(3);
  const [selectedProcedures, setSelectedProcedures] = useState<Record<string, number>>({});

  const totalVisits = Math.max(0, Math.round(weeks * visitsPerWeek));

  // Procedures appearing in this insurance's fee schedule (covered or non-covered)
  const availableProcedures = useMemo(() => {
    if (!feeSchedule) return procedures;
    const ids = new Set(feeSchedule.items.map((i) => i.procedureId));
    return procedures.filter((p) => ids.has(p.id));
  }, [procedures, feeSchedule]);

  const isCovered = (procedureId: string) =>
    !!feeSchedule?.items.find((i) => i.procedureId === procedureId)?.covered;

  const toggleProcedure = (procId: string) => {
    setSelectedProcedures((prev) => {
      if (prev[procId] !== undefined) {
        const next = { ...prev };
        delete next[procId];
        return next;
      }
      return { ...prev, [procId]: totalVisits };
    });
  };

  const setVisitCount = (procId: string, count: number) => {
    setSelectedProcedures((prev) => ({ ...prev, [procId]: Math.max(0, Math.min(count, 999)) }));
  };

  const handleLoadTemplate = () => {
    if (!selectedTemplate) return;
    const result = applyPlanTemplate(selectedTemplate, availableProcedures.map((p) => p.id));
    setWeeks(result.weeks);
    setVisitsPerWeek(result.visitsPerWeek);
    setSelectedProcedures(result.selected);
    toast({
      title: `Loaded "${selectedTemplate.name}"`,
      description: result.skipped > 0
        ? `${result.skipped} procedure${result.skipped === 1 ? ' is' : 's are'} not on this insurance's fee schedule and ${result.skipped === 1 ? 'was' : 'were'} left out.`
        : undefined,
    });
  };

  const templateItems = buildTemplateItems(selectedProcedures, availableProcedures.map((p) => p.id));
  const trimmedTemplateName = templateName.trim();
  const replacesTemplate = templates.some(
    (t) => normalizeTemplateName(t.name) === normalizeTemplateName(trimmedTemplateName),
  );

  const openSaveDialog = () => {
    setTemplateName(selectedTemplate?.name ?? '');
    setSaveOpen(true);
  };

  const handleSaveTemplate = async () => {
    if (!trimmedTemplateName) return;
    try {
      const saved = await saveTemplateMutation.mutateAsync({
        name: trimmedTemplateName,
        weeks: Math.max(0, Math.round(weeks)),
        visits_per_week: Math.max(0, visitsPerWeek),
        items: templateItems,
      });
      setTemplateId(saved.id);
      setSaveOpen(false);
      toast({ title: saved.replaced ? 'Template updated' : 'Template saved', description: trimmedTemplateName });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to save template';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  const handleDeleteTemplate = async () => {
    if (!selectedTemplate) return;
    try {
      await deleteTemplateMutation.mutateAsync(selectedTemplate.id);
      toast({ title: 'Template deleted', description: selectedTemplate.name });
      setTemplateId('');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to delete template';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  const items = Object.entries(selectedProcedures)
    .filter(([, count]) => count > 0)
    .map(([procedure_id, visit_count], idx) => ({
      procedure_id,
      visit_count,
      sort_order: idx,
    }));

  const handleGenerate = async () => {
    if (!id) return;
    if (items.length === 0) {
      toast({ title: 'Add at least one procedure', variant: 'destructive' });
      return;
    }
    try {
      const plan = await saveMutation.mutateAsync({
        verification_id: id,
        weeks,
        visits_per_week: visitsPerWeek,
        total_visits: totalVisits,
        items,
      });
      navigate(`/verification/${id}/treatment-plan/estimate/${plan.id}`);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to save plan';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <Skeleton className="h-[600px] w-full" />
      </AppLayout>
    );
  }

  if (!verification) {
    return (
      <AppLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Verification not found</p>
          <Link to="/"><Button>Return to Dashboard</Button></Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <PageHeader title="Treatment Plan Estimate">
        <Link to={`/verification/${id}/output`}>
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Verification
          </Button>
        </Link>
      </PageHeader>

      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Patient & Insurance</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">{getPatientLabels(practiceSettings).short}</p>
              <p className="font-medium">{verification.patientName}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Insurance</p>
              <p className="font-medium">{insurance?.name || '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Verified</p>
              <p className="font-medium">{verification.date}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Plan Templates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 min-w-0">
                <Select value={templateId} onValueChange={setTemplateId} disabled={templates.length === 0}>
                  <SelectTrigger aria-label="Saved template">
                    <SelectValue placeholder={templates.length === 0 ? 'No saved templates yet' : 'Choose a saved template'} />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} — {t.weeks} wk × {t.visits_per_week}/wk, {t.procedures.length} procedure{t.procedures.length === 1 ? '' : 's'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="gap-2" disabled={!selectedTemplate} onClick={handleLoadTemplate}>
                  <FolderOpen className="w-4 h-4" />
                  Load Template
                </Button>
                <Button type="button" variant="outline" className="gap-2" onClick={openSaveDialog}>
                  <Save className="w-4 h-4" />
                  Save as Template
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Delete template"
                  disabled={!selectedTemplate}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              A template saves the plan duration and the checked procedures with their visit counts. Loading one replaces what is entered below.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Plan Duration</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Number of weeks</label>
              <Input
                type="number"
                min={0}
                value={weeks}
                onChange={(e) => setWeeks(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Visits per week</label>
              <Input
                type="number"
                min={0}
                step="0.5"
                value={visitsPerWeek}
                onChange={(e) => setVisitsPerWeek(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Total planned visits</label>
              <Input type="number" value={totalVisits} readOnly className="bg-muted" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Procedures</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {availableProcedures.length === 0 && (
              <p className="text-sm text-muted-foreground">No procedures available. Add a fee schedule for this insurance.</p>
            )}
            {availableProcedures.map((proc) => {
              const isSelected = selectedProcedures[proc.id] !== undefined;
              const visits = selectedProcedures[proc.id] ?? 0;
              const covered = isCovered(proc.id);
              return (
                <div key={proc.id} className="border border-border rounded-lg p-3">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id={`proc-${proc.id}`}
                      checked={isSelected}
                      onCheckedChange={() => toggleProcedure(proc.id)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <label htmlFor={`proc-${proc.id}`} className="font-medium cursor-pointer">
                          {proc.name} <span className="text-muted-foreground text-xs">({proc.code})</span>
                        </label>
                        <span className={`text-xs px-2 py-0.5 rounded ${covered ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                          {covered ? 'Insurance Covered' : 'Self Pay'}
                        </span>
                      </div>
                      {isSelected && (
                        <div className="mt-3 space-y-2">
                          <div className="flex items-center gap-3">
                            <label className="text-sm text-muted-foreground">Visits:</label>
                            <Input
                              type="number"
                              min={0}
                              value={visits}
                              onChange={(e) => setVisitCount(proc.id, Number(e.target.value) || 0)}
                              className="w-24 h-8"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setVisitCount(proc.id, totalVisits)}
                            >
                              Use plan total ({totalVisits})
                            </Button>
                          </div>
                          {totalVisits > 0 && totalVisits <= 60 && (
                            <div className="flex flex-wrap gap-1">
                              {Array.from({ length: totalVisits }).map((_, i) => {
                                const filled = i < visits;
                                return (
                                  <button
                                    key={i}
                                    type="button"
                                    onClick={() => setVisitCount(proc.id, visits === i + 1 ? i : i + 1)}
                                    className={`w-6 h-6 rounded border text-xs transition-colors ${
                                      filled
                                        ? 'bg-primary border-primary text-primary-foreground'
                                        : 'bg-background border-border hover:bg-accent'
                                    }`}
                                    aria-label={`Visit ${i + 1}`}
                                  >
                                    {i + 1}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button onClick={handleGenerate} disabled={saveMutation.isPending} className="gap-2">
            <FileText className="w-4 h-4" />
            {saveMutation.isPending ? 'Generating…' : 'Generate Estimate'}
          </Button>
        </div>

        {savedPlans.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Saved Plans</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {savedPlans.map((plan) => (
                <div key={plan.id} className="flex items-center justify-between border border-border rounded p-2">
                  <div className="text-sm">
                    <span className="font-medium">{plan.weeks} weeks × {plan.visits_per_week}/wk</span>
                    <span className="text-muted-foreground ml-2">
                      ({plan.total_visits} visits) · {new Date(plan.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Link to={`/verification/${id}/treatment-plan/estimate/${plan.id}`}>
                      <Button size="sm" variant="outline">Open</Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => deleteMutation.mutate({ id: plan.id, verification_id: id! })}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as Template</DialogTitle>
            <DialogDescription>
              Saves {weeks} weeks × {visitsPerWeek} visits per week and {templateItems.length} checked procedure{templateItems.length === 1 ? '' : 's'}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveTemplate();
            }}
            className="space-y-3"
          >
            <div>
              <label htmlFor="template-name" className="text-sm font-medium">Template name</label>
              <Input
                id="template-name"
                value={templateName}
                maxLength={TEMPLATE_NAME_MAX}
                placeholder="e.g. Acute Care – 4 Weeks"
                onChange={(e) => setTemplateName(e.target.value)}
                autoFocus
              />
              {replacesTemplate && (
                <p className="text-sm text-muted-foreground mt-1">
                  A template with this name exists. Saving will replace it.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSaveOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={!trimmedTemplateName || saveTemplateMutation.isPending}>
                {saveTemplateMutation.isPending ? 'Saving…' : replacesTemplate ? 'Replace Template' : 'Save Template'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this template?</AlertDialogTitle>
            <AlertDialogDescription>
              "{selectedTemplate?.name}" will be removed for everyone in the clinic. Estimates already created are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTemplate}>Delete Template</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default TreatmentPlanBuilder;
