import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface SignedVerification {
  id: string;
  verificationId: string;
  patientName: string;
  signedAt: string;
  verificationDate: string;
}

export const useSignedVerifications = () => {
  return useQuery({
    queryKey: ['signed-verifications'],
    queryFn: async (): Promise<SignedVerification[]> => {
      const { data, error } = await supabase
        .from('verification_signatures')
        .select(`
          id,
          signed_at,
          verification_id,
          verifications!inner (
            id,
            patient_name,
            verification_date
          )
        `)
        .eq('status', 'signed')
        .order('signed_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching signed verifications:', error);
        return [];
      }

      return (data || []).map((item: any) => ({
        id: item.id,
        verificationId: item.verification_id,
        patientName: item.verifications.patient_name,
        signedAt: item.signed_at,
        verificationDate: item.verifications.verification_date,
      }));
    },
  });
};
