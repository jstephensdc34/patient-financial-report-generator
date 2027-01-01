import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuthContext } from '@/contexts/AuthContext';
import { hasStaffApproval } from '@/lib/staffAccess';

export interface StaffAccount {
  id: string;
  fullName: string | null;
  email: string | null;
  createdAt: string | null;
  approved: boolean;
}

export function useStaffApproval() {
  const { user, loading } = useAuthContext();
  const query = useQuery({
    queryKey: ['staff-approval', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id)
        .in('role', ['staff', 'admin']);
      if (error) throw error;
      return hasStaffApproval(data.map(row => row.role));
    },
    staleTime: 10_000,
  });

  return {
    isApproved: query.data === true,
    isLoading: loading || (!!user && query.isPending),
    error: query.error,
  };
}

export function useStaffAccounts() {
  const approval = useStaffApproval();
  const query = useQuery({
    queryKey: ['staff-accounts'],
    enabled: approval.isApproved,
    queryFn: async (): Promise<StaffAccount[]> => {
      const [profilesResult, rolesResult] = await Promise.all([
        supabase.from('profiles').select('id,email,full_name,created_at').order('created_at', { ascending: true }),
        supabase.from('user_roles').select('user_id,role'),
      ]);
      if (profilesResult.error) throw profilesResult.error;
      if (rolesResult.error) throw rolesResult.error;

      return (profilesResult.data ?? []).map(profile => ({
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        createdAt: profile.created_at,
        approved: hasStaffApproval(
          (rolesResult.data ?? []).filter(role => role.user_id === profile.id).map(role => role.role),
        ),
      }));
    },
  });

  return {
    ...query,
    data: approval.isApproved ? query.data : undefined,
    isApproved: approval.isApproved,
    isLoading: approval.isLoading || (approval.isApproved && query.isPending),
    error: approval.error ?? query.error,
  };
}

export function useApproveStaffAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc('approve_staff_account', { _user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['staff-approval'] });
    },
  });
}
