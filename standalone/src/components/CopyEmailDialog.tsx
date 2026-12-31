import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { composePatientEmail } from '@/lib/practiceSettings';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { copyText } from '@/lib/clipboard';
import { Check, Copy, Mail } from 'lucide-react';

interface CopyEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientName: string;
  insuranceCompany: string;
  verificationDate: string;
  signingUrl: string;
}


export const CopyEmailDialog = ({
  open,
  onOpenChange,
  patientName,
  insuranceCompany,
  verificationDate,
  signingUrl,
}: CopyEmailDialogProps) => {
  const { settings } = usePracticeSettings();
  const { toast } = useToast();
  const [copiedField, setCopiedField] = useState<'subject' | 'body' | null>(null);

  const { subject: emailSubject, body: emailBody } = composePatientEmail(settings, {
    patientName, insuranceCompany, verificationDate, signingUrl,
  });

  const handleCopy = async (field: 'subject' | 'body') => {
    try {
      await copyText(field === 'subject' ? emailSubject : emailBody);
      setCopiedField(field);
      toast({
        title: field === 'subject' ? 'Subject Copied' : 'Email Copied',
        description: field === 'subject'
          ? 'Paste the subject into your email.'
          : 'Paste the message into Gmail or your preferred email platform.',
      });
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      toast({
        title: 'Copy Failed',
        description: err instanceof Error ? err.message : 'Please select and copy the text manually.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            Copy Email for Signature
          </DialogTitle>
          <DialogDescription>
            Copy the subject and message below into Gmail or your preferred email platform.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="emailSubject">Subject</Label>
              <Button type="button" variant="ghost" size="sm" onClick={() => handleCopy('subject')} className="gap-2">
                {copiedField === 'subject' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedField === 'subject' ? 'Copied' : 'Copy Subject'}
              </Button>
            </div>
            <Input id="emailSubject" value={emailSubject} readOnly />
          </div>
          <div className="space-y-2">
            <Label htmlFor="emailBody">Message</Label>
            <Textarea id="emailBody" value={emailBody} readOnly className="min-h-[320px] resize-y" />
          </div>
          <p className="text-xs text-muted-foreground">
            No email is sent by the app. Remember to paste the signing message into your email and send it to the patient.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={() => handleCopy('body')} className="gap-2">
            {copiedField === 'body' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedField === 'body' ? 'Email Copied' : 'Copy Email'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
