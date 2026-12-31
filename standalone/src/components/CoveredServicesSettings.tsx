import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useCoveredServices, useDeleteCoveredService, useReorderCoveredServices, useSaveCoveredService } from '@/hooks/useCoveredServices';
import { serviceSlug } from '@/lib/coveredServices';
import { useToast } from '@/hooks/use-toast';
import type { ServiceCatalogItem } from '@/types';

function ServiceRow({ row, first, last, busy, save, move, remove }: { row: ServiceCatalogItem; first: boolean; last: boolean; busy: boolean; save: (values: Partial<ServiceCatalogItem> & { id: string }) => void; move: (direction: number) => void; remove: () => void }) {
  const [name, setName] = useState(row.name);
  useEffect(() => setName(row.name), [row.name]);
  return <div role="group" aria-label={row.name} className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
    <Switch aria-label={`Show ${row.name}`} checked={row.is_active} disabled={busy} onCheckedChange={is_active => save({ id: row.id, is_active })} />
    <Input aria-label={`Service name: ${row.name}`} value={name} maxLength={80} onChange={e => setName(e.target.value)} className="flex-1 min-w-[140px]" />
    <Button type="button" variant="ghost" size="icon" aria-label={`Save ${row.name} name`} disabled={busy || name.trim() === row.name || !name.trim()} onClick={() => save({ id: row.id, name: name.trim() })}><Save className="h-4 w-4" /></Button>
    <Button type="button" variant="ghost" size="icon" aria-label={`Move ${row.name} up`} disabled={busy || first} onClick={() => move(-1)}><ArrowUp className="h-4 w-4" /></Button>
    <Button type="button" variant="ghost" size="icon" aria-label={`Move ${row.name} down`} disabled={busy || last} onClick={() => move(1)}><ArrowDown className="h-4 w-4" /></Button>
    <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${row.name}`} disabled={busy} onClick={remove}><Trash2 className="h-4 w-4 text-destructive" /></Button>
    {!row.is_active && <span className="text-xs text-muted-foreground">Hidden on new verifications</span>}
  </div>;
}
export function CoveredServicesSettings() {
  const { data: rows = [], isLoading, error } = useCoveredServices();
  const save = useSaveCoveredService(); const remove = useDeleteCoveredService(); const reorder = useReorderCoveredServices();
  const [name, setName] = useState(''); const [deleting, setDeleting] = useState<ServiceCatalogItem | null>(null);
  const { toast } = useToast(); const busy = save.isPending || remove.isPending || reorder.isPending;
  const reportError = (error: unknown) => toast({ title: 'Unable to save services', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
  const saveRow = async (values: Parameters<typeof save.mutateAsync>[0]) => { try { await save.mutateAsync(values); toast({ title: 'Covered service saved' }); } catch (error) { reportError(error); } };
  const add = async () => {
    try { await save.mutateAsync({ name: name.trim(), slug: `${serviceSlug(name)}_${crypto.randomUUID().slice(0, 8)}`, sort_order: Math.max(-1, ...rows.map(row => row.sort_order)) + 1 }); setName(''); toast({ title: 'Covered service added' }); } catch (error) { reportError(error); }
  };
  const move = async (index: number, direction: number) => {
    const next = [...rows]; const target = index + direction;
    if (target < 0 || target >= rows.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    try { await reorder.mutateAsync(next); } catch (error) { reportError(error); }
  };
  const deleteRow = async () => { if (!deleting) return; try { await remove.mutateAsync(deleting.id); setDeleting(null); toast({ title: 'Covered service deleted' }); } catch (error) { reportError(error); } };
  return <Card>
    <CardHeader><CardTitle>VOB Covered Services</CardTitle><CardDescription>Add, rename, show or hide, and reorder your clinic’s services. Changes save immediately. Saved verifications keep their original names and coverage.</CardDescription></CardHeader>
    <CardContent className="space-y-3">
      {isLoading ? <p>Loading covered services…</p> : error ? <p className="text-destructive">Unable to load services. Please refresh and try again.</p> : <>
        {rows.map((row, index) => <ServiceRow key={row.id} row={row} first={index === 0} last={index === rows.length - 1} busy={busy} save={values => void saveRow(values)} move={direction => void move(index, direction)} remove={() => setDeleting(row)} />)}
        {!rows.length && <p className="text-sm text-muted-foreground">No services yet. Add the first service below.</p>}
        <div className="flex flex-wrap gap-2 pt-2"><Input aria-label="New covered service name" placeholder="e.g., Laser Therapy" value={name} maxLength={80} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (name.trim() && !busy) void add(); } }} className="flex-1" /><Button type="button" disabled={busy || !name.trim()} onClick={() => void add()} className="gap-2"><Plus className="h-4 w-4" />Add Service</Button></div>
      </>}
    </CardContent>
    <AlertDialog open={!!deleting} onOpenChange={open => { if (!open) setDeleting(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete covered service?</AlertDialogTitle><AlertDialogDescription>Delete {deleting?.name} from the clinic list? Existing verifications and shared reports keep this service and its saved coverage. This cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Cancel</AlertDialogCancel><Button type="button" variant="destructive" disabled={remove.isPending} onClick={() => void deleteRow()}>Delete Service</Button></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </Card>;
}
