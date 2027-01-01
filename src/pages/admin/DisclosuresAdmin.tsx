import { useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useDisclosures, useAddDisclosure, useUpdateDisclosure, useDeleteDisclosure } from '@/hooks/useDatabase';
import { useToast } from '@/hooks/use-toast';
import { useStaffApproval } from '@/hooks/useStaffAccess';
import type { Disclosure } from '@/types';
import { Plus, Pencil, Trash2, FileCheck, CheckCircle, Star } from 'lucide-react';

const DisclosuresAdmin = () => {
  const { toast } = useToast();
  const { isApproved, isLoading: approvalLoading, error: approvalError } = useStaffApproval();
  const { data: disclosures = [], isLoading } = useDisclosures();
  const addDisclosure = useAddDisclosure();
  const updateDisclosure = useUpdateDisclosure();
  const deleteDisclosure = useDeleteDisclosure();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDisclosure, setEditingDisclosure] = useState<Disclosure | null>(null);
  const [form, setForm] = useState({ title: '', content: '', isActive: true, isDefault: false });

  if (approvalLoading) {
    return <AppLayout><PageHeader title="Disclosures" /><Skeleton className="h-32 w-full" /></AppLayout>;
  }

  if (approvalError) {
    return <AppLayout><PageHeader title="Disclosures" /><p className="text-destructive">Unable to check staff approval. Please refresh and try again.</p></AppLayout>;
  }

  if (!isApproved) {
    return <AppLayout>
      <PageHeader title="Disclosures" description="Manage disclosure statements for verification forms" />
      <Card><CardContent className="py-8 text-center space-y-3">
        <FileCheck className="w-10 h-10 mx-auto text-muted-foreground" />
        <h2 className="font-display text-lg font-semibold">Staff approval required</h2>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto">Your account can use the rest of the app, but disclosures are hidden until an approved staff member approves you under Practice Settings → Staff Access.</p>
      </CardContent></Card>
    </AppLayout>;
  }

  const resetForm = () => {
    setForm({ title: '', content: '', isActive: true, isDefault: false });
    setEditingDisclosure(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.title || !form.content) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all fields.',
        variant: 'destructive',
      });
      return;
    }

    try {
      if (editingDisclosure) {
        await updateDisclosure.mutateAsync({
          id: editingDisclosure.id,
          ...form,
        });
        toast({ title: 'Disclosure Updated' });
      } else {
        await addDisclosure.mutateAsync(form);
        toast({ title: 'Disclosure Added' });
      }
      resetForm();
      setIsDialogOpen(false);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save disclosure.',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (disclosure: Disclosure) => {
    setEditingDisclosure(disclosure);
    setForm({
      title: disclosure.title,
      content: disclosure.content,
      isActive: disclosure.isActive,
      isDefault: disclosure.isDefault,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDisclosure.mutateAsync(id);
      toast({ title: 'Disclosure Deleted' });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete disclosure.',
        variant: 'destructive',
      });
    }
  };

  const toggleActive = async (disclosure: Disclosure) => {
    try {
      await updateDisclosure.mutateAsync({
        id: disclosure.id,
        isActive: !disclosure.isActive,
      });
      toast({
        title: disclosure.isActive ? 'Disclosure Deactivated' : 'Disclosure Activated',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update disclosure.',
        variant: 'destructive',
      });
    }
  };

  return (
    <AppLayout>
      <PageHeader 
        title="Disclosures" 
        description="Manage disclosure statements for verification forms"
      >
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Disclosure
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display">
                {editingDisclosure ? 'Edit Disclosure' : 'Add New Disclosure'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Benefits Estimate Disclaimer"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Enter the disclosure text..."
                  className="min-h-[120px]"
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="active"
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
                />
                <Label htmlFor="active">Active (available for selection)</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="default"
                  checked={form.isDefault}
                  onCheckedChange={(checked) => setForm({ ...form, isDefault: checked })}
                />
                <Label htmlFor="default">Default (auto-selected on new forms)</Label>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={addDisclosure.isPending || updateDisclosure.isPending}>
                  {editingDisclosure ? 'Update' : 'Add'} Disclosure
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="font-display">All Disclosures</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {disclosures.map((disclosure) => (
                <div
                  key={disclosure.id}
                  className={`p-4 rounded-lg border transition-colors ${
                    disclosure.isActive
                      ? 'bg-secondary border-transparent'
                      : 'bg-muted/50 border-dashed border-border'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        disclosure.isActive ? 'bg-primary/10' : 'bg-muted'
                      }`}>
                        <FileCheck className={`w-5 h-5 ${
                          disclosure.isActive ? 'text-primary' : 'text-muted-foreground'
                        }`} />
                      </div>
                      <div>
                        <p className="font-medium flex items-center gap-2">
                          {disclosure.title}
                          {disclosure.isDefault && (
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                          )}
                          {disclosure.isActive && (
                            <CheckCircle className="w-4 h-4 text-success" />
                          )}
                        </p>
                        {!disclosure.isActive && (
                          <p className="text-xs text-muted-foreground">Inactive</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActive(disclosure)}
                      >
                        {disclosure.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(disclosure)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(disclosure.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{disclosure.content}</p>
                </div>
              ))}
              {disclosures.length === 0 && (
                <p className="text-center py-8 text-muted-foreground">
                  No disclosures added yet. Click "Add Disclosure" to get started.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </AppLayout>
  );
};

export default DisclosuresAdmin;
