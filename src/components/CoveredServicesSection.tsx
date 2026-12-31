import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ClipboardCheck } from 'lucide-react';
import { CoverageEditor } from '@/components/CoverageEditor';
import { useCoveredServices } from '@/hooks/useCoveredServices';
import type { CoveredServiceSnapshot } from '@/types';

export const CoveredServicesSection = ({ rows = [], onChange, animationDelay = '75ms' }: {
  rows?: CoveredServiceSnapshot[]; onChange: (rows: CoveredServiceSnapshot[]) => void; animationDelay?: string;
}) => {
  const catalog = useCoveredServices();
  return <Card className="animate-fade-in" style={{ animationDelay }}>
    <CardHeader><CardTitle className="font-display flex items-center gap-2"><ClipboardCheck className="w-5 h-5 text-primary" />Covered Services</CardTitle></CardHeader>
    <CardContent>{catalog.isLoading ? <p>Loading covered services…</p> : catalog.error ? <p className="text-destructive">Unable to load covered services. Please refresh before saving.</p> : rows.length ? <CoverageEditor rows={rows} onChange={onChange} /> : <p className="text-sm text-muted-foreground">No active services. Add services in Practice Settings.</p>}</CardContent>
  </Card>;
};
