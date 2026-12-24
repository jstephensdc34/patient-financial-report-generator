import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { getPurgeCutoff } from '@/lib/practiceSettings';

const BATCH = 100;

// Runs in the browser as the signed-in staff member (no server job): deletes signed records
// for the whole clinic that were signed before the cutoff. Estimates, signatures and shared
// links are removed with each record by the database. Unsigned records are never touched.
export async function purgeSignedRecords(retentionDays: number): Promise<number> {
  const cutoff = getPurgeCutoff(retentionDays);
  let removed = 0;
  for (;;) {
    const { data, error } = await supabase.from('verification_signatures').select('verification_id')
      .eq('status', 'signed').lt('signed_at', cutoff).order('signed_at', { ascending: true }).order('id', { ascending: true }).limit(BATCH);
    if (error) throw error;
    const ids = [...new Set((data ?? []).map(row => row.verification_id))];
    if (!ids.length) break;
    const { data: deleted, error: deleteError } = await supabase.from('verifications').delete().in('id', ids).select('id');
    if (deleteError) throw deleteError;
    if (!deleted?.length) break;
    removed += deleted.length;
    if ((data ?? []).length < BATCH) break;
  }
  return removed;
}

export function usePurgeSignedRecords() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: purgeSignedRecords,
    onSuccess: removed => {
      if (!removed) return;
      for (const key of ['verifications', 'verification', 'signed-verifications', 'signature-status', 'treatment_plans', 'treatment_plan']) void client.invalidateQueries({ queryKey: [key] });
    },
  });
}
