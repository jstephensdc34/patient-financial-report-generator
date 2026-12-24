import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '@/components/AppLayout';
import { PageHeader } from '@/components/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useProcedures, useInsuranceCompanies, useVerifications, useDisclosures, useDeleteVerification } from '@/hooks/useDatabase';
import { useSignedVerifications } from '@/hooks/useSignedVerifications';
import { useToast } from '@/hooks/use-toast';
import { usePracticeSettings } from '@/hooks/usePracticeSettings';
import { usePurgeSignedRecords } from '@/hooks/useRetention';
import { isAutoPurgeEnabled } from '@/lib/practiceSettings';
import { 
  ClipboardList, 
  Building2, 
  FileText, 
  FileCheck,
  CheckCircle,
  Trash2
} from 'lucide-react';

const Dashboard = () => {
  const { data: procedures = [], isLoading: loadingProcedures } = useProcedures();
  const { data: insuranceCompanies = [], isLoading: loadingInsurance } = useInsuranceCompanies();
  const { data: verifications = [], isLoading: loadingVerifications } = useVerifications();
  const { data: disclosures = [], isLoading: loadingDisclosures } = useDisclosures();
  const { data: signedVerifications = [], isLoading: loadingSignedVerifications } = useSignedVerifications();
  const deleteVerification = useDeleteVerification();
  const { toast } = useToast();
  const { settings, isSuccess: settingsLoaded } = usePracticeSettings();
  const { mutateAsync: purgeSignedRecords } = usePurgeSignedRecords();
  const autoPurgeStarted = useRef(false);
  const retentionDays = settings.retention_days;

  // Retention runs here, in the browser, each time a signed-in person opens the dashboard.
  useEffect(() => {
    if (!settingsLoaded || autoPurgeStarted.current || !isAutoPurgeEnabled(retentionDays)) return;
    autoPurgeStarted.current = true;
    purgeSignedRecords(retentionDays).then(removed => {
      if (removed > 0) toast({ title: 'Older signed records purged', description: `${removed} signed record${removed === 1 ? '' : 's'} older than ${retentionDays} days ${removed === 1 ? 'was' : 'were'} removed.` });
    }).catch(() => { autoPurgeStarted.current = false; });
  }, [settingsLoaded, retentionDays, purgeSignedRecords, toast]);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [verificationToDelete, setVerificationToDelete] = useState<{ id: string; name: string } | null>(null);

  const isLoading = loadingProcedures || loadingInsurance || loadingVerifications || loadingDisclosures;

  const stats = [
    { label: 'Procedures', value: procedures.length, icon: FileText, color: 'bg-primary' },
    { label: 'Insurance Companies', value: insuranceCompanies.length, icon: Building2, color: 'bg-info' },
    { label: 'Verifications', value: verifications.length, icon: ClipboardList, color: 'bg-success' },
    { label: 'Disclosures', value: disclosures.filter(d => d.isActive).length, icon: FileCheck, color: 'bg-warning' },
  ];

  const signedVerificationIds = new Set(signedVerifications.map((s) => s.verificationId));
  const pendingVerifications = verifications.filter((v) => !signedVerificationIds.has(v.id!));

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const handleDeleteClick = (id: string, name: string) => {
    setVerificationToDelete({ id, name });
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!verificationToDelete) return;
    
    try {
      await deleteVerification.mutateAsync(verificationToDelete.id);
      toast({
        title: 'Verification deleted',
        description: `Verification for ${verificationToDelete.name} has been deleted.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete verification. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setDeleteDialogOpen(false);
      setVerificationToDelete(null);
    }
  };

  return (
    <AppLayout>
      <PageHeader 
        title="Dashboard" 
        description="Welcome to ChiroBenefits Insurance Verification System"
      >
        <Link to="/verification">
          <Button className="gap-2">
            <ClipboardList className="w-4 h-4" />
            New Verification
          </Button>
        </Link>
      </PageHeader>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="animate-fade-in">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                    {isLoading ? (
                      <Skeleton className="h-9 w-12 mt-1" />
                    ) : (
                      <p className="text-3xl font-bold font-display text-foreground mt-1">{stat.value}</p>
                    )}
                  </div>
                  <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-primary-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Ready for Signature */}
        <Card className="animate-slide-up">
          <CardHeader>
            <CardTitle className="font-display">Ready for Signature</CardTitle>
            <CardDescription>Verifications awaiting patient signature</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingVerifications ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : pendingVerifications.length === 0 ? (
              <div className="text-center py-8">
                <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground">No verifications yet</p>
                <Link to="/verification">
                  <Button variant="outline" className="mt-4">
                    Create First Verification
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingVerifications.map((v) => (
                  <div key={v.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{v.patientName}</p>
                      <p className="text-sm text-muted-foreground">{v.date}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link to={`/verification/${v.id}/output`}>
                        <Button variant="ghost" size="sm">
                          View
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteClick(v.id!, v.patientName)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Signed Verifications */}
        <Card className="animate-slide-up" style={{ animationDelay: '100ms' }}>
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-success" />
              Signed Documents
            </CardTitle>
            <CardDescription>Verifications signed by patients</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingSignedVerifications ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : signedVerifications.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground">No signed documents yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Send verifications for e-signature
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {signedVerifications.map((sv) => (
                  <div key={sv.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate">{sv.patientName}</p>
                        <Badge variant="default" className="bg-success text-success-foreground text-xs">
                          Signed
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Signed {formatDateTime(sv.signedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Link to={`/verification/${sv.verificationId}/output`}>
                        <Button variant="ghost" size="sm">
                          View
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteClick(sv.verificationId, sv.patientName)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Verification</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the verification for <strong>{verificationToDelete?.name}</strong>? 
              This action cannot be undone and will also remove any associated signature records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default Dashboard;
