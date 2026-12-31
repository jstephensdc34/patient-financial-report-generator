import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { composePatientEmail, DEFAULT_EMAIL_BODY, DEFAULT_EMAIL_SUBJECT, EMAIL_TEMPLATE_TOKENS, type PracticeSettings } from '@/lib/practiceSettings';

export function EmailTemplateSettings({ settings, onChange, saving }: {
  settings: PracticeSettings;
  onChange: (key: keyof PracticeSettings, value: string | boolean | number) => void;
  saving: boolean;
}) {
  const [activeField, setActiveField] = useState<'email_subject_template' | 'email_body_template'>('email_body_template');
  const preview = composePatientEmail(settings, {
    patientName: settings.privacy_mode ? '104532' : 'Sample Patient',
    insuranceCompany: 'Sample Insurance', verificationDate: '12/31/2026',
    signingUrl: 'https://example.com/sign/sample-preview-only',
  });
  const insertToken = (key: string) => {
    const element = document.getElementById(activeField) as HTMLInputElement | HTMLTextAreaElement | null;
    const value = settings[activeField] || (activeField === 'email_body_template' ? DEFAULT_EMAIL_BODY : DEFAULT_EMAIL_SUBJECT);
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? start;
    onChange(activeField, value.slice(0, start) + `{{${key}}}` + value.slice(end));
    element?.focus();
  };
  return <section className="space-y-4">
    <h2 className="font-display text-lg font-semibold border-b border-border pb-3">Patient Email Template</h2>
    <p className="text-sm text-muted-foreground">Customize the subject and full message used by Copy Email. Placeholders fill in for each patient. No email is sent by the app.</p>
    <div className="space-y-2"><Label htmlFor="email_subject_template">Email subject template</Label>
      <Input id="email_subject_template" maxLength={200} value={settings.email_subject_template} onFocus={() => setActiveField('email_subject_template')} onChange={e => onChange('email_subject_template', e.target.value)} />
    </div>
    <div className="space-y-2"><Label htmlFor="email_body_template">Email message template</Label>
      <Textarea id="email_body_template" maxLength={10000} rows={14} className="font-mono text-sm" value={settings.email_body_template} onFocus={() => setActiveField('email_body_template')} onChange={e => onChange('email_body_template', e.target.value)} />
    </div>
    <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
      <p className="text-sm font-medium">Available placeholders (click to insert)</p>
      <div className="flex flex-wrap gap-2">{EMAIL_TEMPLATE_TOKENS.map(([key, description]) => <Button key={key} type="button" variant="outline" size="sm" className="font-mono text-xs" title={description} aria-label={`Insert {{${key}}}`} onMouseDown={e => e.preventDefault()} onClick={() => insertToken(key)}>{`{{${key}}}`}</Button>)}</div>
      <p className="text-xs text-muted-foreground">Keep {'{{signing_url}}'} in the message. In Privacy Mode, {'{{greeting}}'} becomes “Hello” and {'{{patient_name}}'} is blank; {'{{patient_identifier}}'} still uses the record’s ID or initials.</p>
    </div>
    <div className="space-y-2"><div className="flex items-center gap-3"><Switch id="email_signature_enabled" checked={settings.email_signature_enabled} onCheckedChange={value => onChange('email_signature_enabled', value)} /><Label htmlFor="email_signature_enabled">Include email sign-off</Label></div>
      <Textarea aria-label="Email sign-off signature" value={settings.email_signature} disabled={!settings.email_signature_enabled} placeholder={`Thank you,\n${settings.practice_name}`} onChange={e => onChange('email_signature', e.target.value)} />
      <p className="text-xs text-muted-foreground">Use {'{{email_sign_off}}'} wherever you want the sign-off in your message.</p>
    </div>
    <div className="flex flex-wrap gap-3"><Button type="button" variant="outline" onClick={() => { onChange('email_subject_template', DEFAULT_EMAIL_SUBJECT); onChange('email_body_template', DEFAULT_EMAIL_BODY); }}>Restore Email Defaults</Button><Button type="submit" disabled={saving}>Save Email Template</Button></div>
    <div className="rounded-lg border border-border p-4 space-y-3">
      <h3 className="font-semibold text-sm">Email Preview (sample details only)</h3>
      <p className="text-sm break-words"><span className="font-semibold">Subject: </span>{preview.subject}</p>
      <pre className="whitespace-pre-wrap break-words font-sans text-sm">{preview.body}</pre>
    </div>
  </section>;
}