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
