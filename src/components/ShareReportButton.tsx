import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { getPublicAppOrigin } from '@/lib/practiceSettings';
import { useState, type RefObject } from 'react';
import { Link2, Loader2, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { copyText } from '@/lib/clipboard';
import { captureReportHtml } from '@/lib/reportSnapshot';

export function ShareReportButton({ verificationId, planId, reportRef, disabled = false }: { verificationId: string; planId?: string; reportRef: RefObject<HTMLDivElement>; disabled?: boolean }) {
  const { settings } = usePracticeSettings();
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'create' | 'revoke' | null>(null);
  const { toast } = useToast();
  const run = async () => {
    const action = dialog;
    setDialog(null);
    if (!action || busy) return;
    setBusy(true);
    try {
      if (action === 'create' && !reportRef.current) throw new Error('Report is not ready.');
      const html = action === 'create' && reportRef.current ? await captureReportHtml(reportRef.current) : undefined;
      const { data, error } = await supabase.functions.invoke('share-report', { body: { action, verificationId, planId, html } });
      if (error || data?.error) throw new Error(data?.error || 'Unable to share this report.');
      if (action === 'create') {
        if (!data?.token) throw new Error('Unable to create a report link.');
        await copyText(`${getPublicAppOrigin(settings.public_app_url, window.location.origin)}/shared-report#${data.token}`);
      }
      toast({ title: action === 'create' ? 'HTML URL Copied' : 'Shared Links Revoked', description: action === 'create' ? 'The report link is ready to paste and expires in 90 days.' : 'Previously shared links for this report no longer work.' });
    } catch (error) {
      toast({ title: 'Sharing Failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' });
    } finally { setBusy(false); }
  };
  return <>
    <Button variant="outline" className="gap-2" disabled={busy || disabled} onClick={() => setDialog('create')}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}Copy HTML URL
    </Button>
    <Button variant="ghost" size="icon" title="Revoke shared HTML links" aria-label="Revoke shared HTML links" disabled={busy} onClick={() => setDialog('revoke')}><ShieldOff className="h-4 w-4" /></Button>
    <AlertDialog open={dialog !== null} onOpenChange={open => { if (!open) setDialog(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{dialog === 'create' ? 'Share this report?' : 'Revoke shared links?'}</AlertDialogTitle>
          <AlertDialogDescription>{dialog === 'create' ? 'Anyone with this link can view this patient report without signing in for 90 days. Share it only with the patient or authorized apps. This saves a snapshot; future edits require a new link.' : 'All previously copied HTML links for this report will stop working. Signing links are not affected.'}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={run}>{dialog === 'create' ? 'Create & Copy URL' : 'Revoke Links'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}