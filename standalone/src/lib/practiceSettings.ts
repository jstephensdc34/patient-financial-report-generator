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
  default_gfe_disclaimer: '',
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
export const STANDARD_GFE_DISCLAIMER = `You are entitled to receive this Good Faith Estimate of what the charges could be for your care. Under the No Surprises Act, health care providers must give patients who are uninsured or not using insurance an estimate of the expected charges for non-emergency items and services. This estimate is not a contract and does not require you to obtain the items or services listed. If you receive a bill that is at least $400 more than this Good Faith Estimate, you may dispute the bill. Contact our office first to discuss the bill, and you may also start the patient-provider dispute resolution process within 120 calendar days of the bill date. For questions or more information about your right to a Good Faith Estimate, visit www.cms.gov/nosurprises or call 1-800-985-3059. Keep a copy of this Good Faith Estimate for your records.`;
export function getGfeDisclaimer(settings: PracticeSettings): string {
  return settings.default_gfe_disclaimer?.trim() || STANDARD_GFE_DISCLAIMER;
}
