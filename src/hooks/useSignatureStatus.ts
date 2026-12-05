import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface SignatureStatus {
  id: string;
  status: 'pending' | 'sent' | 'signed' | 'expired';
  emailSentAt: string | null;
  signedAt: string | null;
  signatureData: string | null;
  signerIpAddress: string | null;
  signerUserAgent: string | null;
  signingToken: string | null;
  disclosureInitials: Record<string, string> | null;
}

export const useSignatureStatus = (verificationId: string) => {
  return useQuery({
    queryKey: ['signature-status', verificationId],
    queryFn: async (): Promise<SignatureStatus | null> => {
      const { data, error } = await supabase
        .from('verification_signatures')
        .select('id, status, email_sent_at, signed_at, signature_data, signer_ip_address, signer_user_agent, signing_token, disclosure_initials')
        .eq('verification_id', verificationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching signature status:', error);
        return null;
      }

      if (!data) return null;

      return {
        id: data.id,
        status: data.status as SignatureStatus['status'],
        emailSentAt: data.email_sent_at,
        signedAt: data.signed_at,
        signatureData: data.signature_data,
        signerIpAddress: data.signer_ip_address ? String(data.signer_ip_address) : null,
        signerUserAgent: data.signer_user_agent,
        signingToken: data.signing_token,
        disclosureInitials: data.disclosure_initials as Record<string, string> | null,
      };
    },
    enabled: !!verificationId,
  });
};
