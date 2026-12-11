import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HealthStatus from './HealthStatus';
import Login from './pages/Login';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import DashboardHome from '@/pages/dashboard/DashboardHome';
import RolePage from '@/pages/dashboard/RolePage';
// import Items from './page/Items';
import { ThemeProvider } from "@/components/theme-provider"
import Profile from './pages/Profile';
import Users from '@/pages/dashboard/Users';
import Cohorts from '@/pages/dashboard/Cohorts';
import CohortDetail from '@/pages/dashboard/CohortDetail';
import CohortPods from '@/pages/dashboard/CohortPods';
import PodFormPage from '@/pages/PodFormPage';

function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />;
}

function App() {
  return (
     <ThemeProvider defaultTheme="dark" storageKey="BORUS-ui-theme">

    <BrowserRouter>
      <AuthProvider>
        <main>
          <HealthStatus />
          <Routes>
            <Route path="/" element={<RootRedirect />} />
                      <Route path="/login" element={<Login />} />
            <Route path="/pod-form/:cohortId/:token" element={<PodFormPage />} />

            {/* one layout for all roles: /student, /mentor, /guide, /supervisor, /admin, /superadmin */}
            <Route path="/:role" element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="profile" element={<Profile />} />
              <Route path="users" element={<Users />} />
              <Route path="admins" element={<Users fixedRole="admin" title="Admins" />} />
              <Route path="cohorts" element={<Cohorts />} />
              <Route path="cohorts/:cohortId" element={<CohortDetail />} />
              <Route path="cohorts/:cohortId/pods" element={<CohortPods />} />
              {/* put real pages ABOVE this line, e.g. <Route path="logs" element={<Logs />} /> */}
              <Route path=":page" element={<RolePage />} />
            </Route>
          </Routes>
        </main>
      </AuthProvider>
    </BrowserRouter>
     </ThemeProvider>

  );
}

export default App;