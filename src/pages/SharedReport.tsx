import { PracticeBrand } from '@/components/PracticeBrand';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function SharedReport() {
  const { hash } = useLocation();
  const [html, setHtml] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    const token = hash.slice(1);
    setHtml('');
    setError('');
    const robots = document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex,nofollow'; document.head.append(robots);
    const referrer = document.createElement('meta');
    referrer.name = 'referrer'; referrer.content = 'no-referrer'; document.head.append(referrer);
    const load = async () => {
      if (!/^[a-f0-9]{64}$/.test(token)) { setError('This report link is invalid.'); return; }
      const { data, error: requestError } = await supabase.functions.invoke('share-report', { body: { action: 'read', token } });
      if (cancelled) return;
      if (requestError || data?.error || !data?.html) setError('This report link is unavailable or has expired.');
      else setHtml(data.html);
    };
    void load();
    return () => { cancelled = true; robots.remove(); referrer.remove(); };
  }, [hash]);
  if (error) return <main className="min-h-screen flex flex-col items-center justify-center gap-3 p-6"><PracticeBrand className="max-w-sm" /><AlertCircle className="w-8 h-8 text-destructive" /><h1 className="text-xl font-semibold">Report unavailable</h1><p className="text-muted-foreground">{error}</p></main>;
  if (!html) return <main className="min-h-screen flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin text-primary" /><p>Loading report…</p></main>;
  return <main className="h-screen bg-background"><iframe title="Shared patient report" sandbox="" referrerPolicy="no-referrer" srcDoc={html} className="w-full h-full border-0" /></main>;
}