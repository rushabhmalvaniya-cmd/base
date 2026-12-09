import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import { NAV } from '@/config/roles';
import AppSidebar from './AppSidebar';

export default function DashboardLayout() {
  const { role } = useParams();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  if (!user) return <Navigate to="/login" replace />;
  // wrong or unknown role in the URL -> send them to their own dashboard
  if (!NAV[role] || role !== user.role) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  const title =
    NAV[role].find((i) =>
      i.slug ? pathname.startsWith(`/${role}/${i.slug}`) : pathname === `/${role}`
    )?.label ?? 'Dashboard';

  return (
    <SidebarProvider>
      <AppSidebar user={user} onLogout={logout} />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <h1 className="text-sm font-medium">{title}</h1>
        </header>
        <div className="flex-1 p-4 md:p-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}