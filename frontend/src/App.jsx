import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HealthStatus from './HealthStatus';
import Login from './pages/Login';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import DashboardHome from '@/pages/dashboard/DashboardHome';
import RolePage from '@/pages/dashboard/RolePage';
// import Items from './page/Items';

function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? `/${user.role}` : '/login'} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <main>
          <HealthStatus />
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<Login />} />
            {/* <Route path="/items" element={<Items />} /> */}

            {/* one layout for all roles: /student, /mentor, /guide, /supervisor, /admin, /superadmin */}
            <Route path="/:role" element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              {/* put real pages ABOVE this line, e.g. <Route path="logs" element={<Logs />} /> */}
              <Route path=":page" element={<RolePage />} />
            </Route>
          </Routes>
        </main>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;