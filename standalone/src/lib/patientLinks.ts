import { supabase, publicTokenClient } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/schema';
import { randomToken, hashToken, MAX_HTML_BYTES, TOKEN_PATTERN } from './sharedReportPolicy';
import type { PracticeSettings } from './practiceSettings';
export interface SigningPayload {
  html: string;
  clinic: PracticeSettings;
  disclosures: { id: string; title: string; content: string }[];
}
export async function createSigningLink(verificationId: string, payload: SigningPayload): Promise<string> {
  if (new TextEncoder().encode(payload.html).byteLength > MAX_HTML_BYTES) throw new Error('Report is too large.');
  const { data: existing, error: readError } = await supabase.from('verification_signatures').select('id, status').eq('verification_id', verificationId).maybeSingle();
  if (readError) throw readError;
  if (existing?.status === 'signed') throw new Error('This report has already been signed.');
  const token = randomToken();
  const fields = { verification_id: verificationId, token_hash: await hashToken(token), signing_payload: payload as unknown as Json, token_expires_at: new Date().toISOString() };
  // Database trigger assigns expiry; browser time is not trusted.
  const result = existing ? await supabase.from('verification_signatures').update(fields).eq('id', existing.id).select('id').single() : await supabase.from('verification_signatures').insert(fields).select('id').single();
  if (result.error) throw result.error;
  return token;
}
export async function readSigningPayload(token: string): Promise<SigningPayload> {
  const { data, error } = await publicTokenClient(token).from('verification_signatures').select('id, signing_payload, status, token_expires_at').maybeSingle();
  if (error || !data) throw new Error('This signing link is unavailable or has expired.');
  if (data.status === 'signed') throw new Error('This document has already been signed.');
  return data.signing_payload as unknown as SigningPayload;
}
export async function submitSignature(token: string, signature: string, initials: Record<string, string>): Promise<void> {
  const client = publicTokenClient(token);
  const { data: row, error: readError } = await client.from('verification_signatures').select('id, status').maybeSingle();
  if (readError || !row || row.status === 'signed') throw new Error('This document is unavailable or has already been signed.');
  const { error } = await client.from('verification_signatures').update({ signature_data: signature, disclosure_initials: initials, signer_user_agent: navigator.userAgent }).eq('id', row.id);
  if (error) throw new Error('Unable to sign this document. Check your initials and try again.');
  const { data: saved, error: confirmError } = await client.from('verification_signatures').select('status').eq('id', row.id).maybeSingle();
  if (confirmError || saved?.status !== 'signed') throw new Error('The signing link is unavailable or has expired.');
}
export async function createSharedSnapshot(verificationId: string, planId: string | undefined, html: string): Promise<string> {
  if (new TextEncoder().encode(html).byteLength > MAX_HTML_BYTES) throw new Error('Report is too large.');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Please sign in.');
  const token = randomToken();
  const { error } = await supabase.from('shared_report_snapshots').insert({ user_id: user.id, verification_id: verificationId, treatment_plan_id: planId ?? null, report_type: planId ? 'estimate' : 'verification', token_hash: await hashToken(token), html });
  if (error) throw error;
  return token;
}
export async function revokeSharedSnapshots(verificationId: string, planId?: string): Promise<void> {
  let query = supabase.from('shared_report_snapshots').update({ revoked_at: new Date().toISOString() }).eq('verification_id', verificationId).is('revoked_at', null);
  query = planId ? query.eq('treatment_plan_id', planId) : query.is('treatment_plan_id', null);
  const { error } = await query;
  if (error) throw error;
}
export async function readSharedSnapshot(token: string): Promise<string> {
  if (!TOKEN_PATTERN.test(token)) throw new Error('Invalid link.');
  const { data, error } = await publicTokenClient(token).from('shared_report_snapshots').select('html').maybeSingle();
  if (error || !data) throw new Error('This report link is unavailable or has expired.');
  return data.html;
}
