import {
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  LogOut,
  PlusCircle,
  Search,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getApiErrorMessage } from '@/lib/error';
import { cn } from '@/lib/utils';
import { useAppSelector } from '@/store';
import { useLogoutMutation } from '@/store/authApi';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Search;
  end?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/student', label: 'Browse Jobs', icon: Search, end: true },
  { to: '/student/recommended', label: 'AI Match', icon: Sparkles },
  { to: '/student/applications', label: 'My Applications', icon: ClipboardList },
  { to: '/profile', label: 'Profile', icon: UserCircle2 },
];

const RECRUITER_NAV: NavItem[] = [
  { to: '/recruiter', label: 'My Jobs', icon: BriefcaseBusiness, end: true },
  { to: '/recruiter/companies', label: 'Companies', icon: Building2 },
  { to: '/recruiter/jobs/new', label: 'Post Job', icon: PlusCircle },
  { to: '/profile', label: 'Profile', icon: UserCircle2 },
];

export function DashboardLayout() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [logout, { isLoading }] = useLogoutMutation();

  const navItems = user?.role === 'RECRUITER' ? RECRUITER_NAV : STUDENT_NAV;
  const homePath = user?.role === 'RECRUITER' ? '/recruiter' : '/student';

  async function handleLogout() {
    try {
      await logout().unwrap();
      toast.success('Logged out successfully');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to log out'));
    }
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to={homePath} className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BriefcaseBusiness className="size-5" />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight">Job Portal</span>
                {user && (
                  <Badge variant="secondary" className="hidden text-[11px] sm:inline-flex">
                    {user.role}
                  </Badge>
                )}
              </div>
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      )
                    }
                  >
                    <Icon className="size-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <Link
                to="/profile"
                className="flex items-center gap-2.5 rounded-md px-2 py-1 transition-colors hover:bg-muted"
              >
                <UserAvatar name={user.name} photoUrl={user.photoUrl} size="sm" />
                <div className="hidden text-left sm:block">
                  <p className="text-sm font-medium leading-none">{user.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
                </div>
              </Link>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              disabled={isLoading}
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">
                {isLoading ? 'Signing out...' : 'Logout'}
              </span>
            </Button>
          </div>
        </div>

        {/* Mobile navigation */}
        <nav className="flex items-center gap-1 overflow-x-auto border-t px-4 py-2 md:hidden">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )
                }
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
