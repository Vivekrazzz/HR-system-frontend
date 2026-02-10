import api from './api';

export const authService = {
  login: async (email, password) => {
    // Clear any existing session first
    localStorage.clear();
    
    // Attempt to get tokens
    const response = await api.post('/auth/login/', { email, password });
    
    if (response.data.access) {
      const accessToken = response.data.access;
      const refreshToken = response.data.refresh;
      
      // Fetch user profile WITHOUT setting token in localStorage yet
      // This prevents the App.jsx redirect from triggering prematurely
      try {
        const userProfile = await authService.getCurrentUser(accessToken);
        
        // Finalize session only AFTER everything is successful
        localStorage.setItem('token', accessToken);
        localStorage.setItem('refresh', refreshToken);
        localStorage.setItem('role', userProfile.role);
        localStorage.setItem('user', JSON.stringify(userProfile));
        
        // Manually trigger storage event for the current window to update App state
        window.dispatchEvent(new Event('storage'));
        
        return { ...response.data, user: userProfile };
      } catch (profileErr) {
        localStorage.clear();
        throw profileErr;
      }
    }
    return response.data;
  },
  logout: () => {
    localStorage.clear();
    window.dispatchEvent(new Event('storage'));
  },
  getCurrentUser: async (passedToken) => {
    const config = passedToken ? { headers: { Authorization: `Bearer ${passedToken}` } } : {};
    const response = await api.get('/auth/me/', config);
    return response.data;
  },
  updateProfile: async (userData) => {
    // If userData contains a file (avatar), we need to send it as FormData
    let dataToSend = userData;
    let config = {};

    if (userData instanceof FormData) {
        // Let the browser set the Content-Type with the boundary
        // config = { headers: { 'Content-Type': 'multipart/form-data' } };
    }

    const response = await api.patch('/auth/me/', dataToSend, config);
    // Update local storage if profile update is successful
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const updatedUser = { ...user, ...response.data };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('user-update')); // Dispatch custom event
    return response.data;
  },
  registerEmployeeByAdmin: async (userData) => {
    const response = await api.post('/auth/admin/register/', userData);
    return response.data;
  },
  getEmployee: async (id) => {
    const response = await api.get(`/auth/employees/${id}/`);
    return response.data;
  },
  updateEmployee: async (id, userData) => {
    const response = await api.patch(`/auth/employees/${id}/`, userData);
    return response.data;
  },
  deleteEmployee: async (id) => {
    const response = await api.delete(`/auth/employees/${id}/`);
    return response.data;
  },
  resetPassword: async (id) => {
    const response = await api.post(`/auth/employees/${id}/reset-password/`);
    return response.data;
  }
};

export const taskService = {
  getMyTasks: async () => {
    const response = await api.get('/tasks/my/');
    return response.data;
  },
  assignTask: async (taskData) => {
    const response = await api.post('/tasks/assign/', taskData);
    return response.data;
  },
  getAllEmployees: async () => {
    const response = await api.get('/auth/employees/');
    return response.data;
  },
  updateTask: async (id, data) => {
    const response = await api.patch(`/tasks/${id}/`, data);
    return response.data;
  },
  getTask: async (id) => {
    const response = await api.get(`/tasks/${id}/`);
    return response.data;
  },
  getAllTasks: async () => {
    const response = await api.get('/tasks/');
    return response.data;
  },
  deleteTask: async (id) => {
    const response = await api.delete(`/tasks/${id}/`);
    return response.data;
  }
};

export const attendanceService = {
  checkIn: async (data) => {
    const response = await api.post('/attendance/checkin/', data);
    return response.data;
  },
  checkOut: async (data) => {
    const response = await api.patch('/attendance/checkout/', data);
    return response.data;
  },
  getLogs: async (date) => {
    const response = await api.get('/attendance/logs/', { params: { date } });
    return response.data;
  },
  getStatus: async () => {
    const response = await api.get('/attendance/status/');
    return response.data;
  }
};

export const projectService = {
  getProjects: async () => {
    const response = await api.get('/projects/projects/');
    return response.data;
  },
  getProject: async (id) => {
    const response = await api.get(`/projects/projects/${id}/`);
    return response.data;
  },
  createProject: async (data) => {
    const response = await api.post('/projects/projects/', data);
    return response.data;
  },
  inviteMember: async (projectId, data) => {
    const response = await api.post(`/projects/projects/${projectId}/invite/`, data);
    return response.data;
  },
  getInvitations: async () => {
    const response = await api.get('/projects/projects/invitations/');
    return response.data;
  },
  acceptInvitation: async (id) => {
    const response = await api.post(`/projects/memberships/${id}/accept/`);
    return response.data;
  },
  rejectInvitation: async (id) => {
    const response = await api.post(`/projects/memberships/${id}/reject/`);
    return response.data;
  },
  getProjectTasks: async (id) => {
    const response = await api.get(`/projects/projects/${id}/tasks/`);
    return response.data;
  },
  createProjectTask: async (id, taskData) => {
    const response = await api.post(`/projects/projects/${id}/tasks/`, taskData);
    return response.data;
  },
  updateProject: async (id, data) => {
    const response = await api.patch(`/projects/projects/${id}/`, data);
    return response.data;
  },
  deleteProject: async (id) => {
    const response = await api.delete(`/projects/projects/${id}/`);
    return response.data;
  }
};

export const timeLogService = {
  getMyTimeLogs: async (dateFrom, dateTo) => {
    const params = {};
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    const response = await api.get('/tasks/timelogs/my/', { params });
    return response.data;
  },
  getAllTimeLogs: async () => {
    const response = await api.get('/tasks/timelogs/');
    return response.data;
  },
  createTimeLog: async (data) => {
    const response = await api.post('/tasks/timelogs/', data);
    return response.data;
  },
  updateTimeLog: async (id, data) => {
    const response = await api.patch(`/tasks/timelogs/${id}/`, data);
    return response.data;
  },
  deleteTimeLog: async (id) => {
    const response = await api.delete(`/tasks/timelogs/${id}/`);
    return response.data;
  }
};

export const chatService = {
  getMessages: async (params) => {
    const response = await api.get('/chat/messages/', { params });
    return response.data;
  },
  sendMessage: async (data) => {
    const response = await api.post('/chat/messages/', data);
    return response.data;
  }
};

export const leaveService = {
  requestLeave: async (data) => {
    const response = await api.post('/attendance/leaves/request/', data);
    return response.data;
  },
  getMyLeaves: async () => {
    const response = await api.get('/attendance/leaves/my/');
    return response.data;
  },
  getSubordinateLeaves: async () => {
    const response = await api.get('/attendance/leaves/subordinate/');
    return response.data;
  },
  approveLeave: async (id, status) => {
    const response = await api.patch(`/attendance/leaves/approve/${id}/`, { status });
    return response.data;
  },
  getWhosOut: async () => {
    const response = await api.get('/attendance/leaves/whos-out/');
    return response.data;
  }
};

export const notificationService = {
  getNotifications: async () => {
    const response = await api.get('/notifications/');
    return response.data;
  },
  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread_count/');
    return response.data;
  },
  markAsRead: async (id) => {
    const response = await api.post(`/notifications/${id}/mark_as_read/`);
    return response.data;
  },
  markAllAsRead: async () => {
    const response = await api.post('/notifications/mark_all_as_read/');
    return response.data;
  }
};

