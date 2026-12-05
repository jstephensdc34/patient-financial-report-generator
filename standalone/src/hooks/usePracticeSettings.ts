import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { DEFAULT_PRACTICE_SETTINGS, validatePracticeSettings, type PracticeSettings } from '@/lib/practiceSettings';

export function usePracticeSettings() {
  const query = useQuery({
    queryKey: ['practice-settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('practice_settings').select('*').eq('id', true).single();
      if (error) throw error;
      return { ...DEFAULT_PRACTICE_SETTINGS, ...data };
    },
    staleTime: 60_000,
  });
  return { ...query, settings: query.data ?? DEFAULT_PRACTICE_SETTINGS };
}
// Any signed-in user may manage the admin panel (no admin-only restriction).
export function usePracticeAdmin() {
  const { user, loading } = useAuthContext();
  return { isAdmin: !!user, isLoading: !!loading };
}
export function useSavePracticeSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (settings: PracticeSettings) => {
      const validation = validatePracticeSettings(settings);
      if (validation) throw new Error(validation);
      const { data, error } = await supabase.from('practice_settings').update({ ...settings, practice_name: settings.practice_name.trim(), id: true }).eq('id', true).select('*').single();
      if (error) throw error;
      return data;
    },
    onSuccess: data => client.setQueryData(['practice-settings'], data),
  });
}
