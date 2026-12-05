import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PracticeBrand } from '@/components/PracticeBrand';
import { SignaturePad } from '@/components/SignaturePad';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { readSigningPayload, submitSignature, type SigningPayload } from '@/lib/patientLinks';
import { Loader2, CheckCircle } from 'lucide-react';

export default function SignDocument() {
  const { token } = useParams<{ token: string }>();
  const [payload, setPayload] = useState<SigningPayload | null>(null);
  const [error, setError] = useState('');
  const [initials, setInitials] = useState<Record<string, string>>({});
  const [signature, setSignature] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [signed, setSigned] = useState(false);
  useEffect(() => {
    let active = true;
    setPayload(null); setError(''); setInitials({}); setSignature(null); setAgreed(false); setSigned(false);
    if (!token) { setError('Invalid signing link.'); return; }
    const robots = document.createElement('meta'); robots.name = 'robots'; robots.content = 'noindex,nofollow'; document.head.append(robots);
    void readSigningPayload(token).then(data => { if (active) setPayload(data); }).catch(err => { if (active) setError(err instanceof Error ? err.message : 'Unable to load this document.'); });
    return () => { active = false; robots.remove(); };
  }, [token]);
  const ready = !!signature && agreed && !!payload && payload.disclosures.every(d => /^[A-Z]{2,5}$/.test(initials[d.id] || ''));
  const submit = async () => {
    if (!token || !signature || !ready || busy) return;
    setBusy(true); setError('');
    try { await submitSignature(token, signature, initials); setSigned(true); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to record signature.'); }
    finally { setBusy(false); }
  };
  if (signed) return <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center"><PracticeBrand settings={payload?.clinic} /><CheckCircle className="h-10 w-10 text-success" /><h1 className="text-2xl">Document Signed Successfully</h1><p className="text-muted-foreground">Your signature has been saved with this report.</p></main>;
  if (!payload) return <main className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center"><PracticeBrand />{error ? <><h1 className="text-2xl">Document unavailable</h1><p role="alert" className="text-muted-foreground">{error}</p></> : <Loader2 className="h-8 w-8 text-primary animate-spin" />}</main>;
  return <main className="max-w-4xl mx-auto p-4 sm:p-8 space-y-6">
    <PracticeBrand settings={payload.clinic} contact />
    <h1 className="text-2xl font-display">Patient Financial Report</h1>
    <iframe title="Patient report to sign" sandbox="" referrerPolicy="no-referrer" srcDoc={payload.html} className="w-full h-[720px] border border-border bg-card" />
    <section className="space-y-5">
      {payload.disclosures.map(d => <div key={d.id} className="border-b border-border pb-4 space-y-2"><h2 className="font-semibold">{d.title}</h2><p className="text-sm whitespace-pre-wrap text-muted-foreground">{d.content}</p><Label htmlFor={`initials-${d.id}`}>Initials</Label><Input id={`initials-${d.id}`} maxLength={5} className="w-20" value={initials[d.id] || ''} onChange={e => setInitials(old => ({ ...old, [d.id]: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') }))} disabled={busy} /></div>)}
      <SignaturePad onSignatureChange={setSignature} disabled={busy} />
      <div className="flex items-start gap-3"><Checkbox id="agree" checked={agreed} disabled={busy} onCheckedChange={v => setAgreed(v === true)} /><Label htmlFor="agree" className="leading-relaxed">I have reviewed this report and its disclosures, understand that benefits are estimates, and agree to be financially responsible for amounts not covered by insurance.</Label></div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button className="w-full" size="lg" disabled={!ready || busy} onClick={submit}>{busy ? 'Recording Signature…' : 'Sign Document'}</Button>
    </section>
  </main>;
}
