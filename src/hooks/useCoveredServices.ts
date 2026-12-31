import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { ServiceCatalogItem } from '@/types';

export function useCoveredServices() {
  return useQuery({ queryKey: ['coveredServices'], queryFn: async () => {
    const rows: ServiceCatalogItem[] = [];
    let offset = 0;
    while (true) {
      const { data, error } = await supabase.from('covered_services').select('*').order('sort_order').order('id').range(offset, offset + 499);
      if (error) throw error;
      if (!data.length) break;
      rows.push(...data); offset += data.length;
    }
    return rows;
  } });
}
export function useSaveCoveredService() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (row: { id?: string; slug?: string; name?: string; sort_order?: number; is_active?: boolean }) => {
    const { id, ...values } = row;
    if (values.name !== undefined && (!values.name.trim() || values.name.trim().length > 80)) throw new Error('Enter a service name between 1 and 80 characters.');
    const result = id ? await supabase.from('covered_services').update(values).eq('id', id).select().single()
      : await supabase.from('covered_services').insert({ slug: values.slug!, name: values.name!.trim(), sort_order: values.sort_order ?? 0, is_active: true }).select().single();
    if (result.error) throw result.error;
    return result.data;
  }, onSuccess: () => client.invalidateQueries({ queryKey: ['coveredServices'] }) });
}
export function useDeleteCoveredService() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (id: string) => {
    const { error } = await supabase.from('covered_services').delete().eq('id', id); if (error) throw error;
  }, onSuccess: () => client.invalidateQueries({ queryKey: ['coveredServices'] }) });
}
// One request makes reordering atomic, including ties in the previous order.
export function useReorderCoveredServices() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (rows: ServiceCatalogItem[]) => {
    const { error } = await supabase.from('covered_services').upsert(rows.map((row, sort_order) => ({ ...row, sort_order })), { onConflict: 'id' });
    if (error) throw error;
  }, onSuccess: () => client.invalidateQueries({ queryKey: ['coveredServices'] }) });
}
