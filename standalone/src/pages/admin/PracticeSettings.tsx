import { useEffect, useState } from 'react';
import { Save, Upload, Loader2, RotateCcw } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { PracticeBrand } from '@/components/PracticeBrand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { usePracticeSettings, usePracticeAdmin, useSavePracticeSettings } from '@/hooks/usePracticeSettings';
import { DEFAULT_PRACTICE_SETTINGS, STANDARD_GFE_DISCLAIMER, validatePracticeSettings, type PracticeSettings } from '@/lib/practiceSettings';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export default function PracticeSettingsPage() {
  const { settings, isLoading, error } = usePracticeSettings();
  const { isAdmin, isLoading: roleLoading } = usePracticeAdmin();
  const save = useSavePracticeSettings();
  const { toast } = useToast();
  const [form, setForm] = useState<PracticeSettings>(DEFAULT_PRACTICE_SETTINGS);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { if (!dirty) setForm(settings); }, [settings, dirty]);
  const update = (key: keyof PracticeSettings, value: string | boolean) => { setDirty(true); setForm(previous => ({ ...previous, [key]: value })); };
  const upload = async (file?: File) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast({ title: 'Logo not accepted', description: 'Choose a PNG, JPG, or WebP image up to 5 MB.', variant: 'destructive' }); return;
    }
    setUploading(true);
    try {
      const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
      const path = `${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from('practice-logos').upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      update('logo_url', supabase.storage.from('practice-logos').getPublicUrl(path).data.publicUrl);
    } catch (error) { toast({ title: 'Upload failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' }); }
    finally { setUploading(false); }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validatePracticeSettings(form);
    if (validation) { toast({ title: 'Check your settings', description: validation, variant: 'destructive' }); return; }
    try { await save.mutateAsync(form); setDirty(false); toast({ title: 'Practice settings saved' }); }
    catch (error) { toast({ title: 'Save failed', description: error instanceof Error ? error.message : 'Please try again.', variant: 'destructive' }); }
  };
  if (roleLoading || isLoading) return <AppLayout><p className="text-muted-foreground">Loading practice settings…</p></AppLayout>;
  if (!isAdmin) return <AppLayout><PageHeader title="Practice Settings" /><p className="text-muted-foreground">Please sign in to manage practice settings.</p></AppLayout>;
  if (error) return <AppLayout><p className="text-destructive">Unable to load practice settings. Please refresh and try again.</p></AppLayout>;
  const fields: { key: keyof PracticeSettings; label: string; type?: string }[] = [
    { key: 'practice_name', label: 'Practice name' }, { key: 'tagline', label: 'Tagline / subheading' },
    { key: 'phone', label: 'Phone number', type: 'tel' }, { key: 'contact_email', label: 'Contact email', type: 'email' },
    { key: 'website_url', label: 'Website URL', type: 'url' }, { key: 'public_app_url', label: 'Default public app domain', type: 'url' },
  ];
  return <AppLayout>
    <form onSubmit={submit} className="max-w-5xl">
      <PageHeader title="Practice Settings"><Button type="submit" disabled={save.isPending || uploading || !dirty} className="gap-2">{save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Save Changes</Button></PageHeader>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_280px] gap-8">
        <div className="space-y-8">
          <section className="space-y-5"><h2 className="font-display text-lg font-semibold border-b border-border pb-3">Clinic Profile</h2>
            <div className="grid sm:grid-cols-2 gap-5">{fields.map(field => <div className="space-y-2" key={field.key}><Label htmlFor={field.key}>{field.label}</Label><Input id={field.key} type={field.type ?? 'text'} required={field.key === 'practice_name'} value={String(form[field.key])} placeholder={field.key === 'public_app_url' ? window.location.origin : undefined} onChange={e => update(field.key, e.target.value)} /></div>)}</div>
            <div className="space-y-2"><Label htmlFor="address">Address</Label><Textarea id="address" value={form.address} onChange={e => update('address', e.target.value)} /></div>
          </section>
          <section className="space-y-4"><h2 className="font-display text-lg font-semibold border-b border-border pb-3">Clinic Logo</h2>
            <div className="flex flex-wrap items-center gap-3"><Button asChild variant="outline" disabled={uploading}><label className="cursor-pointer gap-2">{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}Upload Logo<input type="file" aria-label="Upload clinic logo" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={uploading} onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} /></label></Button><span className="text-xs text-muted-foreground">PNG, JPG, WebP · 5 MB maximum</span></div>
            <div className="space-y-2"><Label htmlFor="logo_url">Logo image URL</Label><Input id="logo_url" type="url" placeholder="https://example.com/logo.png" value={form.logo_url} onChange={e => update('logo_url', e.target.value)} /></div>
            <Button type="button" variant="ghost" size="sm" disabled={!form.logo_url} onClick={() => update('logo_url', '')} className="gap-2"><RotateCcw className="w-4 h-4" />Remove Logo</Button>
          </section>
          <section className="space-y-4"><h2 className="font-display text-lg font-semibold border-b border-border pb-3">Email Sign-off</h2>
            <div className="flex items-center gap-3"><Switch id="email_signature_enabled" checked={form.email_signature_enabled} onCheckedChange={value => update('email_signature_enabled', value)} /><Label htmlFor="email_signature_enabled">Include email sign-off</Label></div>
            <Textarea aria-label="Email sign-off signature" value={form.email_signature} disabled={!form.email_signature_enabled} placeholder={`Thank you,\n${form.practice_name}`} onChange={e => update('email_signature', e.target.value)} className="min-h-[120px]" />
          </section>
          <section className="space-y-4"><h2 className="font-display text-lg font-semibold border-b border-border pb-3">Good Faith Estimate Disclaimer</h2>
            <p className="text-sm text-muted-foreground">Printed at the bottom of every Good Faith Estimate. Leave blank to use the standard No Surprises Act wording.</p>
            <Textarea id="default_gfe_disclaimer" aria-label="Default Good Faith Estimate disclaimer" value={form.default_gfe_disclaimer} placeholder={STANDARD_GFE_DISCLAIMER} onChange={e => update('default_gfe_disclaimer', e.target.value)} className="min-h-[160px]" />
            <Button type="button" variant="outline" size="sm" onClick={() => update('default_gfe_disclaimer', STANDARD_GFE_DISCLAIMER)} className="gap-2"><RotateCcw className="w-4 h-4" />Reset to Standard Wording</Button>
          </section>
        </div>
        <aside className="lg:border-l border-border lg:pl-6 space-y-4"><h2 className="text-sm font-semibold text-muted-foreground">Live Preview</h2><div className="border border-border rounded-lg p-5 bg-card"><PracticeBrand settings={form} contact /></div></aside>
      </div>
    </form>
  </AppLayout>;
}
