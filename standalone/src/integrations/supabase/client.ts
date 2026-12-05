import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './schema';
import { TOKEN_PATTERN } from '@/lib/sharedReportPolicy';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const configurationError = !url || !key ? 'Database connection is not configured.' : null;
let configuredClient: SupabaseClient<Database> | undefined;
if (!configurationError) configuredClient = createClient<Database>(url, key);
// Keep initialization safe even with missing configuration; the entry point shows setup status.
export const supabase: SupabaseClient<Database> = new Proxy({} as SupabaseClient<Database>, {
  get(_target, property) {
    if (!configuredClient) throw new Error('Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY before deploying.');
    const value = Reflect.get(configuredClient, property);
    return typeof value === 'function' ? value.bind(configuredClient) : value;
  },
});
export function publicTokenClient(token: string): SupabaseClient<Database> {
  if (!TOKEN_PATTERN.test(token) || configurationError) throw new Error('Invalid or unavailable link.');
  return createClient<Database>(url, key, {
    global: { headers: { 'x-patient-token': token } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
