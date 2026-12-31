import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PRACTICE_SETTINGS, getPublicAppOrigin, getEmailSignOff, validatePracticeSettings } from './practiceSettings';

test('unconfigured public domain uses this deployment origin', () => {
  assert.equal(getPublicAppOrigin('', 'https://new-clinic.example'), 'https://new-clinic.example');
});
test('configured public domain applies to signing and sharing origins', () => {
  assert.equal(getPublicAppOrigin('https://patients.clinic.example/', 'https://preview.example'), 'https://patients.clinic.example');
});
test('unsafe public domains cannot replace deployment origin', () => {
  assert.equal(getPublicAppOrigin('javascript:alert(1)', 'https://clinic.example'), 'https://clinic.example');
});
test('sign-off toggle can omit signature', () => {
  assert.equal(getEmailSignOff({ ...DEFAULT_PRACTICE_SETTINGS, email_signature_enabled: false, email_signature: 'Clinic Team' }), '');
});
test('custom sign-off replaces generic signature', () => {
  assert.equal(getEmailSignOff({ ...DEFAULT_PRACTICE_SETTINGS, email_signature: 'Best regards,\nYour Clinic' }), 'Best regards,\nYour Clinic');
});
test('logo URL rejects executable protocols', () => {
  assert.equal(validatePracticeSettings({ ...DEFAULT_PRACTICE_SETTINGS, logo_url: 'javascript:alert(1)' }), 'Please enter an HTTPS logo URL.');
});

import { getPatientLabels, getPurgeCutoff, isAutoPurgeEnabled, RETENTION_OPTIONS, PRIVACY_HELPER_TEXT } from './practiceSettings';
test('privacy mode relabels the patient identifier', () => {
  assert.equal(getPatientLabels({ privacy_mode: false }).field, 'Patient Name');
  assert.equal(getPatientLabels({ privacy_mode: true }).field, 'Patient ID / Initials');
  assert.equal(getPatientLabels({ privacy_mode: true }).helper, PRIVACY_HELPER_TEXT);
});
test('retention offers manual only, 7, 30, 60 and 90 days', () => {
  assert.deepEqual(RETENTION_OPTIONS.map(option => option.value), [0, 7, 30, 60, 90]);
  assert.equal(RETENTION_OPTIONS[0].label, 'Manual Only (Off)');
});
test('auto-purge is off for manual only and unknown windows', () => {
  assert.equal(isAutoPurgeEnabled(0), false);
  assert.equal(isAutoPurgeEnabled(45), false);
  assert.equal(isAutoPurgeEnabled(60), true);
});
test('purge cutoff is the retention window before now', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  assert.equal(getPurgeCutoff(60, now), '2026-10-25T12:00:00.000Z');
  assert.equal(getPurgeCutoff(7, now), '2026-12-17T12:00:00.000Z');
});
test('manual purge with retention off covers every signed record', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  assert.equal(getPurgeCutoff(0, now), now.toISOString());
});
test('settings reject an unsupported retention window', () => {
  assert.equal(validatePracticeSettings({ ...DEFAULT_PRACTICE_SETTINGS, retention_days: 45 }), 'Please choose a data retention option.');
});

import { composePatientEmail, validateEmailTemplates, DEFAULT_EMAIL_BODY } from './practiceSettings';
const emailDetails = { patientName: 'Alex Smith', insuranceCompany: 'Sample Payer', verificationDate: '12/31/2026', signingUrl: 'https://example.com/sign/private-token' };
test('default email retains the patient details, signing URL and existing sign-off', () => {
  const email = composePatientEmail({ ...DEFAULT_PRACTICE_SETTINGS, email_signature: 'Clinic Team' }, emailDetails);
  assert.equal(email.subject, 'Action Required: Patient Financial Report');
  assert.ok(email.body.startsWith('Dear Alex Smith,'));
  assert.ok(email.body.includes(emailDetails.signingUrl));
  assert.ok(email.body.endsWith('Clinic Team'));
});
test('custom subject and full body replace defaults with single-pass placeholders', () => {
  const email = composePatientEmail({ ...DEFAULT_PRACTICE_SETTINGS, email_subject_template: '{{clinic_name}}: {{patient_name}}', email_body_template: 'Custom instructions\n{{signing_url}}\n{{email_sign_off}}', email_signature_enabled: false }, emailDetails);
  assert.equal(email.subject, 'Your Clinic Name: Alex Smith');
  assert.equal(email.body, `Custom instructions\n${emailDetails.signingUrl}`);
  assert.equal(composePatientEmail({ ...DEFAULT_PRACTICE_SETTINGS, email_body_template: '{{patient_identifier}} {{signing_url}}' }, { ...emailDetails, patientName: '{{clinic_name}}' }).body, `{{clinic_name}} ${emailDetails.signingUrl}`);
});
test('privacy mode uses neutral greetings and suppresses the patient-name placeholder', () => {
  const email = composePatientEmail({ ...DEFAULT_PRACTICE_SETTINGS, privacy_mode: true, email_body_template: '{{greeting}}|{{patient_name}}|{{patient_label}}|{{patient_identifier}}|{{signing_url}}' }, { ...emailDetails, patientName: '104532' });
  assert.equal(email.body, `Hello||Patient ID / Initials|104532|${emailDetails.signingUrl}`);
});
test('email templates require the signing placeholder and reject unknown placeholders', () => {
  assert.match(validateEmailTemplates({ ...DEFAULT_PRACTICE_SETTINGS, email_body_template: 'No link' })!, /Include/);
  assert.match(validateEmailTemplates({ ...DEFAULT_PRACTICE_SETTINGS, email_subject_template: '{{unknown}}' })!, /Unknown placeholder/);
  assert.equal(validateEmailTemplates({ ...DEFAULT_PRACTICE_SETTINGS, email_body_template: DEFAULT_EMAIL_BODY }), null);
});
