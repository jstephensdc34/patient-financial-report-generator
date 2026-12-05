import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { SHARE_LIFETIME_DAYS, MAX_HTML_BYTES, isReportAvailable, ownsReport, matchesPlan } from './policy.ts';

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('read'), token: z.string().regex(/^[a-f0-9]{64}$/) }),
  z.object({ action: z.literal('create'), verificationId: z.string().uuid(), planId: z.string().uuid().optional(), html: z.string().min(1).max(MAX_HTML_BYTES) }),
  z.object({ action: z.literal('revoke'), verificationId: z.string().uuid(), planId: z.string().uuid().optional() }),
]);
const hashToken = async (token: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))).map(b => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async req => {
  const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer' },
  });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return respond({ error: 'Method not allowed' }, 405);
  try {
    if (Number(req.headers.get('content-length') || 0) > MAX_HTML_BYTES + 10_000) return respond({ error: 'Report is too large' }, 413);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return respond({ error: 'Invalid report request' }, 400);
    const input = parsed.data;
    const url = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!url || !serviceKey || !anonKey) return respond({ error: 'Sharing is unavailable' }, 503);
    const admin = createClient(url, serviceKey);
    if (input.action === 'read') {
      const { data, error } = await admin.from('shared_report_snapshots').select('html, expires_at, revoked_at').eq('token_hash', await hashToken(input.token)).maybeSingle();
      if (error) throw error;
      if (!data || !isReportAvailable(data.expires_at, data.revoked_at)) return respond({ error: 'This report link is unavailable or has expired.' }, 404);
      return respond({ html: data.html });
    }
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return respond({ error: 'Please sign in' }, 401);
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: auth, error: authError } = await userClient.auth.getClaims(authorization.slice(7));
    const userId = auth?.claims?.sub;
    if (authError || !userId) return respond({ error: 'Please sign in' }, 401);
    const { data: verification, error: verificationError } = await userClient.from('verifications').select('id, user_id').eq('id', input.verificationId).maybeSingle();
    if (verificationError || !verification || !ownsReport(verification.user_id, userId)) return respond({ error: 'Report not found or access denied' }, 404);
    if (input.planId) {
      const { data: plan, error } = await userClient.from('treatment_plans').select('verification_id').eq('id', input.planId).maybeSingle();
      if (error || !plan || !matchesPlan(input.verificationId, plan.verification_id)) return respond({ error: 'Estimate not found or access denied' }, 404);
    }
    if (input.action === 'revoke') {
      let query = admin.from('shared_report_snapshots').update({ revoked_at: new Date().toISOString() }).eq('user_id', userId).eq('verification_id', input.verificationId).is('revoked_at', null);
      query = input.planId ? query.eq('treatment_plan_id', input.planId) : query.is('treatment_plan_id', null);
      const { error } = await query;
      if (error) throw error;
      return respond({ success: true });
    }
    if (new TextEncoder().encode(input.html).byteLength > MAX_HTML_BYTES) return respond({ error: 'Report is too large' }, 413);
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b => b.toString(16).padStart(2, '0')).join('');
    const expiresAt = new Date(Date.now() + SHARE_LIFETIME_DAYS * 86400000).toISOString();
    const { error } = await admin.from('shared_report_snapshots').insert({ user_id: userId, verification_id: input.verificationId, treatment_plan_id: input.planId || null, report_type: input.planId ? 'estimate' : 'verification', token_hash: await hashToken(token), html: input.html, expires_at: expiresAt });
    if (error) throw error;
    return respond({ token, expiresAt });
  } catch {
    return respond({ error: 'Unable to process this report request' }, 500);
  }
});