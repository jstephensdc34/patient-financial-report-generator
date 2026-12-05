import { useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useProcedures, useAddProcedure, useUpdateProcedure, useDeleteProcedure } from '@/hooks/useDatabase';
import { useToast } from '@/hooks/use-toast';
import type { Procedure } from '@/types';
import { Plus, Pencil, Trash2 } from 'lucide-react';

const ProceduresAdmin = () => {
  const { toast } = useToast();
  const { data: procedures = [], isLoading } = useProcedures();
  const addProcedure = useAddProcedure();
  const updateProcedure = useUpdateProcedure();
  const deleteProcedure = useDeleteProcedure();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProcedure, setEditingProcedure] = useState<Procedure | null>(null);
  const [form, setForm] = useState({ name: '', code: '', baselineCost: '' });

  const resetForm = () => {
    setForm({ name: '', code: '', baselineCost: '' });
    setEditingProcedure(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.name || !form.code || !form.baselineCost) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      if (editingProcedure) {
        await updateProcedure.mutateAsync({
          id: editingProcedure.id,
          name: form.name,
          code: form.code,
          baselineCost: parseFloat(form.baselineCost),
        });
        toast({ title: 'Procedure Updated' });
      } else {
        await addProcedure.mutateAsync({
          name: form.name,
          code: form.code,
          baselineCost: parseFloat(form.baselineCost),
        });
        toast({ title: 'Procedure Added' });
      }
      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save procedure.',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (procedure: Procedure) => {
    setEditingProcedure(procedure);
    setForm({
      name: procedure.name,
      code: procedure.code,
      baselineCost: procedure.baselineCost.toString(),
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProcedure.mutateAsync(id);
      toast({ title: 'Procedure Deleted' });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete procedure.',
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
        title="Procedures" 
        description="Manage chiropractic procedures and their baseline costs"
      >
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Procedure
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">
                {editingProcedure ? 'Edit Procedure' : 'Add New Procedure'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="name">Procedure Name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Spinal Adjustment"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">CPT Code</Label>
                <Input
                  id="code"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder="e.g., 98940"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cost">Baseline Cost (without insurance)</Label>
                <Input
                  id="cost"
                  type="number"
                  value={form.baselineCost}
                  onChange={(e) => setForm({ ...form, baselineCost: e.target.value })}
                  placeholder="e.g., 75.00"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addProcedure.isPending || updateProcedure.isPending}>
                  {editingProcedure ? 'Update' : 'Add'} Procedure
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="font-display">All Procedures</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {procedures.map((procedure) => (
                <div
                  key={procedure.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-secondary hover:bg-muted transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium">{procedure.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Code: {procedure.code} • Baseline: {formatCurrency(procedure.baselineCost)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(procedure)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(procedure.id)}>
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
              {procedures.length === 0 && (
                <p className="text-center py-8 text-muted-foreground">
                  No procedures added yet. Click "Add Procedure" to get started.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
};

export default ProceduresAdmin;
