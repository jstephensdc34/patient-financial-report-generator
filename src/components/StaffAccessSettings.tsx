import { Loader2, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useApproveStaffAccount, useStaffAccounts } from '@/hooks/useStaffAccess';
import { useToast } from '@/hooks/use-toast';

export function StaffAccessSettings() {
  const { data: accounts = [], isApproved, isLoading, error } = useStaffAccounts();
  const approve = useApproveStaffAccount();
  const { toast } = useToast();

  const approveAccount = async (id: string) => {
    try {
      await approve.mutateAsync(id);
      toast({ title: 'Staff member approved', description: 'They can now view and manage disclosures.' });
    } catch (caught) {
      toast({ title: 'Approval failed', description: caught instanceof Error ? caught.message : 'Please try again.', variant: 'destructive' });
    }
  };

  return <section className="space-y-4">
    <h2 className="font-display text-lg font-semibold border-b border-border pb-3">Staff Access</h2>
    <p className="text-sm text-muted-foreground">Sign-up stays open, but new accounts cannot view or manage disclosures until an approved staff member approves them here. This approval applies only to disclosures.</p>
    {isLoading ? (
      <div className="space-y-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
    ) : error ? (
      <p className="text-sm text-destructive">Unable to check staff access. Please refresh and try again.</p>
    ) : !isApproved ? (
      <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
        Your account is waiting for staff approval. An approved staff member can approve you here; disclosures are hidden until then.
      </div>
    ) : (
      <div className="rounded-lg border border-border divide-y divide-border">
        {accounts.map(account => <div key={account.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="font-medium truncate">{account.fullName || account.email || 'Staff account'}</p>
            {account.fullName && account.email && <p className="text-sm text-muted-foreground truncate">{account.email}</p>}
          </div>
          {account.approved ? (
            <Badge variant="secondary">Approved</Badge>
          ) : (
            <Button type="button" size="sm" className="gap-2" disabled={approve.isPending} onClick={() => void approveAccount(account.id)}>
              {approve.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
              Approve
            </Button>
          )}
        </div>)}
        {accounts.length === 0 && <p className="p-4 text-sm text-muted-foreground">No staff accounts found.</p>}
      </div>
    )}
  </section>;
}
