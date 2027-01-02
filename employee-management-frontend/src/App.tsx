import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Login from './Login';
import Tasks from './Tasks';
import AdminDashboard from './AdminDashboard';
import AssignTask from './AssignTask';
import EmployeeDashboard from './EmployeeDashboard';
import Attendance from './Attendance';
import EmployeesList from './EmployeesList';
import Layout from './Layout';
import Profile from './Profile';
import Performance from './Performance';
import EODReports from './EODReports';
import AdminRequests from './AdminRequests';
import EmployeeRequests from './EmployeeRequests';
import Announcements from './Announcements';
import ToDoList from './ToDoList';
import Projects from './Projects';
import ProjectDetail from './ProjectDetail';
import CreateProject from './CreateProject';
const SPECIAL_EOD_EMAIL = 'accounts@mavionaerospace.com';

function ProtectedRoute({
  children,
  allowedRoles,
  allowSpecialEod = false,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
  allowSpecialEod?: boolean;
}) {
  const { user, isInitialized } = useAuth();

  if (!isInitialized) return null;
  if (!user) return <Navigate to="/login" replace />;

  const isSpecialAccountant =
    (user.email || '').toLowerCase() === SPECIAL_EOD_EMAIL;

  if (!allowedRoles.includes(user.role) && !(allowSpecialEod && isSpecialAccountant)) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin/tasks" element={<ProtectedRoute allowedRoles={['admin']}><Tasks /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/todo" element={<ToDoList />} />

      {/* Shared Routes */}
      <Route path="/profile" element={<ProtectedRoute allowedRoles={['admin', 'employee', 'intern', 'special_employee']}><Profile /></ProtectedRoute>} />
      <Route
  path="/projects"
  element={
    <ProtectedRoute allowedRoles={['admin', 'employee', 'intern', 'special_employee', 'admin']}>
      <Projects />
    </ProtectedRoute>
  }
/>
<Route
  path="/projects/:id"
  element={
    <ProtectedRoute allowedRoles={['admin', 'employee', 'intern', 'special_employee', 'admin']}>
      <ProjectDetail />
    </ProtectedRoute>
  }
/>
<Route
  path="/admin/projects/new"
  element={
    <ProtectedRoute allowedRoles={['admin']}>
      <CreateProject />
    </ProtectedRoute>
  }
/>
      {/* Admin Routes */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/assign-task" element={<ProtectedRoute allowedRoles={['admin']}><AssignTask /></ProtectedRoute>} />
      <Route path="/admin/employees-list" element={<ProtectedRoute allowedRoles={['admin']}><Layout><EmployeesList /></Layout></ProtectedRoute>} />
      <Route path="/admin/performance" element={<ProtectedRoute allowedRoles={['admin']}><Performance /></ProtectedRoute>} />
      <Route path="/attendance" element={<ProtectedRoute allowedRoles={['admin', 'special_employee']}><Attendance /></ProtectedRoute>} />
      <Route
        path="/admin/eod-reports"
        element={
          <ProtectedRoute allowedRoles={['admin']} allowSpecialEod>
            <EODReports />
          </ProtectedRoute>
        }
      />
      <Route path="/admin/requests" element={<ProtectedRoute allowedRoles={['admin']}><AdminRequests /></ProtectedRoute>} />
      <Route path="/admin/announcements" element={<ProtectedRoute allowedRoles={['admin']}><Announcements /></ProtectedRoute>} />

      {/* Employee Routes */}
      <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'special_employee', 'admin']}><EmployeeDashboard /></ProtectedRoute>} />
      <Route path="/employee/requests" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'special_employee', 'admin']}><EmployeeRequests /></ProtectedRoute>} />
      <Route path="/employee/performance" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'special_employee', 'admin']}><Performance /></ProtectedRoute>} />
      <Route path="/employee/announcements" element={<ProtectedRoute allowedRoles={['employee', 'intern', 'special_employee', 'admin']}><Announcements /></ProtectedRoute>} />
    </Routes>
  );
}

function App() {
  // 👇 Register PWA service worker (frontend only)
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/service-worker.js')
          .then((reg) => console.log('SW registered:', reg.scope))
          .catch((err) => console.error('SW registration failed:', err));
      });
    }
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
