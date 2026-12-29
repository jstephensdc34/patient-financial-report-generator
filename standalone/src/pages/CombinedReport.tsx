import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import BenefitsOutput from './BenefitsOutput';
import TreatmentPlanEstimate from './TreatmentPlanEstimate';

const CombinedReport = () => {
  const { id, planId } = useParams<{ id: string; planId: string }>();

  return (
    <AppLayout>
      <div className="no-print">
        <PageHeader
          title="Verification & Treatment Estimate"
          description="The verification prints first, followed by the estimate on a new page."
          className="flex-wrap gap-3 [&>div:last-child]:flex-wrap"
        >
          <Link to={`/verification/${id}/treatment-plan/estimate/${planId}`}>
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Estimate
            </Button>
          </Link>
          <Button onClick={() => window.print()} className="gap-2">
            <Printer className="w-4 h-4" />
            Print Both
          </Button>
        </PageHeader>
      </div>

      <div className="space-y-8 print:space-y-0">
        <BenefitsOutput embedded />
        <div className="print-break">
          <TreatmentPlanEstimate embedded planId={planId} />
        </div>
      </div>
    </AppLayout>
  );
};

export default CombinedReport;
