export const DEFAULT_PRACTICE_SETTINGS = {
  id: true,
  practice_name: 'Integrative Health & Chiropractic',
  tagline: 'Personalized care. Clear benefits.',
  address: '123 Wellness Way, Your City, ST 00000',
  phone: '(555) 010-0000',
  contact_email: 'hello@example.com',
  website_url: 'https://example.com',
  email_signature: '',
  email_signature_enabled: true,
  logo_url: '',
  public_app_url: '',
};
export type PracticeSettings = typeof DEFAULT_PRACTICE_SETTINGS;
export function getPublicAppOrigin(configured: string, currentOrigin: string): string {
  if (!configured.trim()) return currentOrigin;
  try {
    const url = new URL(configured.trim());
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.origin : currentOrigin;
  } catch { return currentOrigin; }
}
export function isSafeImageUrl(value: string): boolean {
  if (!value.trim()) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
  catch { return false; }
}
export function getEmailSignOff(settings: PracticeSettings): string {
  if (!settings.email_signature_enabled) return '';
  return settings.email_signature.trim() || `Thank you,\n${settings.practice_name}`;
}
export function validatePracticeSettings(settings: PracticeSettings): string | null {
  if (!settings.practice_name.trim()) return 'Please enter your practice name.';
  if (!isSafeImageUrl(settings.logo_url)) return 'Please enter an HTTPS logo URL.';
  if (settings.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.contact_email)) return 'Please enter a valid contact email.';
  for (const value of [settings.website_url, settings.public_app_url]) {
    if (!value.trim()) continue;
    try { const url = new URL(value); if (url.protocol !== 'https:' || url.username || url.password) return 'Website and public app addresses must use HTTPS.'; }
    catch { return 'Please enter a complete HTTPS address.'; }
  }
  return null;
}
