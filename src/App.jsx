import { useSelector } from 'react-redux';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import CheckInPage from './pages/CheckInPage';
import CheckOutPage from './pages/CheckOutPage';
import './index.css';

import DashboardHome from './pages/DashboardHome';
import AdminTasksPage from './pages/AdminTasksPage';

import ManageEmployeesPage from './pages/ManageEmployeesPage';
import EditEmployeePage from './pages/EditEmployeePage';
import AttendanceLogsPage from './pages/AttendanceLogsPage';
import TasksPage from './pages/TasksPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import ProjectInvitationsPage from './pages/ProjectInvitationsPage';
import TaskDetailPage from './pages/TaskDetailPage';
import TimeLogPage from './pages/TimeLogPage';
import ProfilePage from './pages/ProfilePage';
import LeavePage from './pages/LeavePage';
import DashboardLayout from './components/DashboardLayout';
import { Toaster } from "@/components/ui/sonner"

function App() {
  const { isAuthenticated } = useSelector((state) => state.auth);

  return (
    <Router>
      <Routes>
        <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />} />
        <Route 
          path="/dashboard/*" 
          element={
            isAuthenticated ? (
              <DashboardLayout>
                <Routes>
                  <Route path="/" element={<DashboardHome />} />
                  <Route path="check-in" element={<CheckInPage />} />
                  <Route path="check-out" element={<CheckOutPage />} />
                  <Route path="tasks" element={<TasksPage />} />
                  <Route path="tasks/:id" element={<TaskDetailPage />} />
                  <Route path="time-logs" element={<TimeLogPage />} />
                  <Route path="projects" element={<ProjectsPage />} />
                  <Route path="projects/:id" element={<ProjectDetailPage />} />
                  <Route path="projects/:projectId/project/:taskId" element={<TaskDetailPage />} />
                  <Route path="invitations" element={<ProjectInvitationsPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="leave" element={<LeavePage />} />
                  <Route path="admin/manage" element={<ManageEmployeesPage />} />
                  <Route path="admin/edit/:id" element={<EditEmployeePage />} />
                  <Route path="admin/tasks" element={<AdminTasksPage />} />
                  <Route path="attendance-logs" element={<AttendanceLogsPage />} />
                  {/* Catch-all to redirect to dashboard home */}
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </DashboardLayout>
            ) : <Navigate to="/" />
          } 
        />
      </Routes>
      <Toaster />
    </Router>
  );
}

export default App;
