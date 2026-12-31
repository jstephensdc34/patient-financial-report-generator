export const DEFAULT_PRACTICE_SETTINGS = {
  id: true,
  practice_name: 'Your Clinic Name',
  tagline: 'Personalized care. Clear benefits.',
  address: '123 Wellness Way, Your City, ST 00000',
  phone: '(555) 010-0000',
  contact_email: 'hello@example.com',
  website_url: 'https://example.com',
  email_subject_template: '',
  email_body_template: '',
  email_signature: '',
  email_signature_enabled: true,
  logo_url: '',
  public_app_url: '',
  default_gfe_disclaimer: '',
  privacy_mode: false,
  retention_days: 0,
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
  const emailError = validateEmailTemplates(settings);
  if (emailError) return emailError;
  if (!settings.practice_name.trim()) return 'Please enter your practice name.';
  if (!isSafeImageUrl(settings.logo_url)) return 'Please enter an HTTPS logo URL.';
  if (settings.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.contact_email)) return 'Please enter a valid contact email.';
  for (const value of [settings.website_url, settings.public_app_url]) {
    if (!value.trim()) continue;
    try { const url = new URL(value); if (url.protocol !== 'https:' || url.username || url.password) return 'Website and public app addresses must use HTTPS.'; }
    catch { return 'Please enter a complete HTTPS address.'; }
  }
  if (!RETENTION_OPTIONS.some(option => option.value === settings.retention_days)) return 'Please choose a data retention option.';
  return null;
}
export const STANDARD_GFE_DISCLAIMER = `You are entitled to receive this Good Faith Estimate of what the charges could be for your care. Under the No Surprises Act, health care providers must give patients who are uninsured or not using insurance an estimate of the expected charges for non-emergency items and services. This estimate is not a contract and does not require you to obtain the items or services listed. If you receive a bill that is at least $400 more than this Good Faith Estimate, you may dispute the bill. Contact our office first to discuss the bill, and you may also start the patient-provider dispute resolution process within 120 calendar days of the bill date. For questions or more information about your right to a Good Faith Estimate, visit www.cms.gov/nosurprises or call 1-800-985-3059. Keep a copy of this Good Faith Estimate for your records.`;
export function getGfeDisclaimer(settings: PracticeSettings): string {
  return settings.default_gfe_disclaimer?.trim() || STANDARD_GFE_DISCLAIMER;
}

export const PRIVACY_HELPER_TEXT = 'Enter EHR ID or initials — avoid full name for minimal PHI';
// One source for every patient identifier label, so Privacy Mode relabels all screens and reports together.
export function getPatientLabels(settings: Pick<PracticeSettings, 'privacy_mode'>) {
  return settings.privacy_mode
    ? { field: 'Patient ID / Initials', short: 'Patient ID / Initials', placeholder: 'e.g. 104532 or J.S.', helper: PRIVACY_HELPER_TEXT, missing: 'a patient ID or initials', privacy: true }
    : { field: 'Patient Name', short: 'Patient', placeholder: 'Enter patient name', helper: '', missing: 'patient name', privacy: false };
}
export const RETENTION_OPTIONS = [
  { value: 0, label: 'Manual Only (Off)' },
  { value: 7, label: '7 Days' },
  { value: 30, label: '30 Days' },
  { value: 60, label: '60 Days' },
  { value: 90, label: '90 Days' },
];
export function isAutoPurgeEnabled(retentionDays: number): boolean {
  return RETENTION_OPTIONS.some(option => option.value === retentionDays) && retentionDays > 0;
}
// Signed records signed before this moment are purged. With retention off, a manual purge clears every signed record.
export function getPurgeCutoff(retentionDays: number, now: Date = new Date()): string {
  const days = isAutoPurgeEnabled(retentionDays) ? retentionDays : 0;
  return new Date(now.getTime() - days * 86_400_000).toISOString();
}

export const DEFAULT_EMAIL_SUBJECT = 'Action Required: Patient Financial Report';
export const DEFAULT_EMAIL_BODY = `{{greeting}},

Your insurance benefits verification is ready for your review and electronic signature.

{{patient_label}}: {{patient_identifier}}
Insurance: {{insurance_company}}
Date: {{verification_date}}

Review and sign your document using this secure link:
{{signing_url}}

This link expires in 48 hours. Please complete your signature before then.

If you have any questions about your benefits verification, please contact our office.

{{email_sign_off}}`;
export const EMAIL_TEMPLATE_TOKENS = [
  ['greeting', 'Dear patient name, or Hello in Privacy Mode'],
  ['patient_name', 'Patient name (blank in Privacy Mode)'],
  ['patient_identifier', 'The name, ID or initials entered on the record'],
  ['patient_label', 'Patient or Patient ID / Initials'],
  ['clinic_name', 'Practice name'],
  ['insurance_company', 'Insurance company'],
  ['verification_date', 'Verification date'],
  ['signing_url', 'Private signing link (required in the message)'],
  ['email_sign_off', 'Your sign-off below, if enabled'],
] as const;
export function validateEmailTemplates(settings: PracticeSettings): string | null {
  if (settings.email_subject_template.length > 200) return 'Keep the email subject to 200 characters or fewer.';
  if (settings.email_body_template.length > 10000) return 'Keep the email message to 10,000 characters or fewer.';
  const body = settings.email_body_template.trim() || DEFAULT_EMAIL_BODY;
  if (!/\{\{\s*signing_url\s*\}\}/.test(body)) return 'Include {{signing_url}} in the email message so patients can sign.';
  for (const template of [settings.email_subject_template, body]) {
    const tokens = [...template.matchAll(/\{\{\s*(\w+)\s*\}\}/g)];
    const unknown = tokens.find(match => !EMAIL_TEMPLATE_TOKENS.some(([key]) => key === match[1]));
    if (unknown) return `Unknown placeholder: ${unknown[0]}. Use one of the available placeholders.`;
  }
  return null;
}
export function composePatientEmail(settings: PracticeSettings, details: {
  patientName: string; insuranceCompany: string; verificationDate: string; signingUrl: string;
}) {
  const labels = getPatientLabels(settings);
  const values: Record<string, string> = {
    greeting: labels.privacy || !details.patientName ? 'Hello' : `Dear ${details.patientName}`,
    patient_name: labels.privacy ? '' : details.patientName,
    patient_identifier: details.patientName,
    patient_label: labels.short,
    clinic_name: settings.practice_name,
    insurance_company: details.insuranceCompany,
    verification_date: details.verificationDate,
    signing_url: details.signingUrl,
    email_sign_off: getEmailSignOff(settings),
  };
  const replace = (template: string) => template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => values[key] ?? '').trim();
  return {
    subject: replace(settings.email_subject_template.trim() || DEFAULT_EMAIL_SUBJECT).replace(/[\r\n]+/g, ' '),
    body: replace(settings.email_body_template.trim() || DEFAULT_EMAIL_BODY),
  };
}
