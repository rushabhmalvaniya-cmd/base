import { Navigate, Outlet, useParams } from 'react-router-dom';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/context/AuthContext';
import { BreadcrumbProvider } from '@/context/BreadcrumbContext';
import { NAV } from '@/config/roles';
import GlobalSearch from '@/components/GlobalSearch';
import AppSidebar from './AppSidebar';
import Crumbs from './Crumbs';

export default function DashboardLayout() {
  const { role } = useParams();
  const { user, logout } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: window.location.pathname + window.location.search }} />;
  }
  // wrong or unknown role in the URL -> send them to their own dashboard
  if (!NAV[role] || role !== user.role) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return (
    <BreadcrumbProvider>
      <SidebarProvider>
        <AppSidebar user={user} onLogout={logout} />
        <SidebarInset className="min-w-0">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />

            <Crumbs />

            <div className="ml-auto shrink-0">
              <GlobalSearch role={role} />
            </div>
          </header>
          <div className="flex-1 p-4 md:p-6">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </BreadcrumbProvider>
  );
}