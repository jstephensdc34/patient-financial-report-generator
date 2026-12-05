import { PracticeBrand } from '@/components/PracticeBrand';
import { usePracticeAdmin } from '@/hooks/usePracticeSettings';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  ClipboardList, 
  Settings, 
  Building2, 
  FileText, 
  DollarSign,
  FileCheck,
  Home,
  LogOut
} from 'lucide-react';
import { useAuthContext } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const navItems = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/verification', label: 'New Verification', icon: ClipboardList },
  { to: '/admin/procedures', label: 'Procedures', icon: FileText },
  { to: '/admin/insurance', label: 'Insurance Companies', icon: Building2 },
  { to: '/admin/fee-schedules', label: 'Fee Schedules', icon: DollarSign },
  { to: '/admin/disclosures', label: 'Disclosures', icon: FileCheck },
  { to: '/admin/practice-settings', label: 'Practice Settings', icon: Settings },
];

export function AppSidebar() {
  const { isAdmin } = usePracticeAdmin();
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuthContext();
  const { toast } = useToast();

  const handleLogout = async () => {
    const { error } = await signOut();
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to log out. Please try again.',
        variant: 'destructive',
      });
      return;
    }
    toast({
      title: 'Logged out',
      description: 'You have been successfully logged out.',
    });
    navigate('/login');
  };

  return (
    <aside className="w-64 shrink-0 min-h-screen bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border">
        <PracticeBrand />
        <p className="text-xs text-muted-foreground mt-1">Insurance Verification</p>
      </div>

      <nav className="flex-1 p-4">
        <div className="space-y-1">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-card'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-8">
          <div className="flex items-center gap-2 px-4 mb-3">
            <Settings className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Admin
            </span>
          </div>
          <div className="space-y-1">
            {navItems.slice(2).filter(item => item.to !== '/admin/practice-settings' || isAdmin).map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-card'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  )}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-border space-y-3">
        {user && (
          <div className="bg-secondary/50 rounded-lg p-3">
            <p className="text-xs text-muted-foreground mb-1">Logged in as</p>
            <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
          </div>
        )}
        <Button
          variant="outline"
          className="w-full justify-start gap-2"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </Button>
      </div>
    </aside>
  );
}
