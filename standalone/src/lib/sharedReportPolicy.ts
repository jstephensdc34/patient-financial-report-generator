export const SHARE_LIFETIME_DAYS = 90;
export const SIGNING_LIFETIME_HOURS = 48;
export const MAX_HTML_BYTES = 2_000_000;
export function isReportAvailable(expiresAt: string, revokedAt: string | null, now = Date.now()): boolean {
  return !revokedAt && Date.parse(expiresAt) > now;
}
export const ownsReport = (owner: string | null, user: string) => owner === user;
export const matchesPlan = (verification: string, planVerification: string) => verification === planVerification;
export const TOKEN_PATTERN = /^[a-f0-9]{64}$/;
export function randomToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
}
export async function hashToken(token: string): Promise<string> {
  if (!TOKEN_PATTERN.test(token)) throw new Error('Invalid link');
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');
}
