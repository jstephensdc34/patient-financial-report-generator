import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ClipboardCheck } from 'lucide-react';
import type { CoveredServices } from '@/types';

interface CoveredServicesSectionProps {
  coveredServices: CoveredServices | undefined;
  onChange: (services: CoveredServices) => void;
  animationDelay?: string;
}

const SERVICE_CATEGORIES = [
  { key: 'exams', label: 'Exams' },
  { key: 'xrays', label: 'X-Rays' },
  { key: 'therapies', label: 'Therapies' },
  { key: 'massage', label: 'Massage' },
  { key: 'spinalAdjustment', label: 'Spinal Adjustment' },
  { key: 'extraspinalAdjustment', label: 'Extra-spinal Adjustments' },
  { key: 'acupuncture', label: 'Acupuncture' },
] as const;

export const CoveredServicesSection = ({
  coveredServices = {},
  onChange,
  animationDelay = '75ms',
}: CoveredServicesSectionProps) => {
  const handleChange = (key: keyof CoveredServices, value: boolean | null) => {
    onChange({
      ...coveredServices,
      [key]: value,
    });
  };

  return (
    <Card className="animate-fade-in" style={{ animationDelay }}>
      <CardHeader>
        <CardTitle className="font-display flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-primary" />
          Covered Services
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {SERVICE_CATEGORIES.map(({ key, label }) => {
            const isAcupuncture = key === 'acupuncture';
            const currentValue = coveredServices[key];
            
            // For acupuncture, 'unknown' is stored as undefined/null but explicitly selected
            // We need a way to distinguish "not set" from "unknown" - we'll use null for unknown
            const radioValue = currentValue === true 
              ? 'yes' 
              : currentValue === false 
                ? 'no' 
                : isAcupuncture && currentValue === null
                  ? 'unknown'
                  : '';
            
            return (
              <div key={key} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border">
                <Label className="font-medium text-sm">{label}</Label>
                <RadioGroup
                  value={radioValue}
                  onValueChange={(value) => {
                    if (value === 'yes') handleChange(key, true);
                    else if (value === 'no') handleChange(key, false);
                    else if (value === 'unknown') handleChange(key, null);
                  }}
                  className="flex gap-3"
                >
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="yes" id={`${key}-yes`} className="h-4 w-4" />
                    <Label htmlFor={`${key}-yes`} className="text-sm font-normal cursor-pointer">
                      Yes
                    </Label>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <RadioGroupItem value="no" id={`${key}-no`} className="h-4 w-4" />
                    <Label htmlFor={`${key}-no`} className="text-sm font-normal cursor-pointer">
                      No
                    </Label>
                  </div>
                  {isAcupuncture && (
                    <div className="flex items-center gap-1.5">
                      <RadioGroupItem value="unknown" id={`${key}-unknown`} className="h-4 w-4" />
                      <Label htmlFor={`${key}-unknown`} className="text-sm font-normal cursor-pointer">
                        Unknown
                      </Label>
                    </div>
                  )}
                </RadioGroup>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
