import { useState, useEffect } from 'react';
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
import DashboardLayout from './components/DashboardLayout';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    const handleStorageChange = () => {
      setIsAuthenticated(!!localStorage.getItem('token'));
    };
    window.addEventListener('storage', handleStorageChange);
    // Remove interval, rely on storage event and manual state changes
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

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
    </Router>
  );
}

export default App;
