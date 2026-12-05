import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { isSafeImageUrl, type PracticeSettings } from '@/lib/practiceSettings';
import { cn } from '@/lib/utils';

export function PracticeBrand({ settings: supplied, compact = false, contact = false, className }: { settings?: PracticeSettings; compact?: boolean; contact?: boolean; className?: string }) {
  const { settings: saved } = usePracticeSettings();
  const settings = supplied ?? saved;
  const [failedUrl, setFailedUrl] = useState('');
  const showLogo = settings.logo_url && isSafeImageUrl(settings.logo_url) && failedUrl !== settings.logo_url;
  return <div className={cn('min-w-0 space-y-1 break-words', className)}>
    <div className="flex flex-wrap items-center gap-2 justify-start">
      {showLogo ? <img src={settings.logo_url} alt={`${settings.practice_name} logo`} referrerPolicy="no-referrer" onError={() => setFailedUrl(settings.logo_url)} className={cn('object-contain max-w-[120px] shrink-0', compact ? 'h-8' : 'h-12')} /> : <Building2 className={cn('text-primary shrink-0', compact ? 'h-6 w-6' : 'h-9 w-9')} />}
      <p className={cn('font-display font-semibold text-foreground min-w-0', compact ? 'text-xs leading-tight' : 'text-base leading-snug')}>{settings.practice_name}</p>
    </div>
    {settings.tagline && <p className="text-xs text-muted-foreground">{settings.tagline}</p>}
    {contact && <div className="text-[10px] leading-snug text-muted-foreground">
      {settings.address && <p className="whitespace-pre-line">{settings.address}</p>}
      <p>{[settings.phone, settings.contact_email, settings.website_url].filter(Boolean).join(' · ')}</p>
    </div>}
  </div>;
}
