/**
 * API Services Module
 * 
 * This module provides service functions for all API interactions in the HR system.
 * Each service is organized by feature area (auth, tasks, attendance, etc.)
 * and provides methods for CRUD operations and specialized endpoints.
 */

import api from './api';

// ============================================================================
// AUTHENTICATION SERVICE
// ============================================================================
/**
 * Authentication and user management service
 * Handles login, logout, profile management, and employee CRUD operations
 */
export const authService = {
  /**
   * Login user with email and password
   * 
   * This function performs a multi-step login process:
   * 1. Clears any existing session
   * 2. Authenticates and gets JWT tokens
   * 3. Fetches user profile
   * 4. Stores all data in localStorage
   * 
   * @param {string} email - User's email address
   * @param {string} password - User's password
   * @returns {Promise<Object>} Login response with tokens and user data
   */
  login: async (email, password) => {
    // Clear any existing session first
    localStorage.clear();
    
    // Attempt to get tokens from backend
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
        // If profile fetch fails, clear everything and throw error
        localStorage.clear();
        throw profileErr;
      }
    }
    return response.data;
  },

  /**
   * Logout current user
   * Clears all authentication data from localStorage and triggers storage event
   */
  logout: () => {
    localStorage.clear();
    window.dispatchEvent(new Event('storage'));
  },

  /**
   * Get current user profile
   * 
   * @param {string} passedToken - Optional JWT token (used during login)
   * @returns {Promise<Object>} User profile data
   */
  getCurrentUser: async (passedToken) => {
    const config = passedToken ? { headers: { Authorization: `Bearer ${passedToken}` } } : {};
    const response = await api.get('/auth/me/', config);
    return response.data;
  },

  /**
   * Update current user's profile
   * Supports both JSON data and FormData (for file uploads like avatars)
   * 
   * @param {Object|FormData} userData - User data to update
   * @returns {Promise<Object>} Updated user data
   */
  updateProfile: async (userData) => {
    const config = {};
    // If userData is FormData, let browser set Content-Type with boundary
    // Otherwise, axios will use application/json by default

    const response = await api.patch('/auth/me/', userData, config);
    
    // Update local storage with new user data
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const updatedUser = { ...user, ...response.data };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    
    // Trigger events to update UI
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('user-update'));
    
    return response.data;
  },

  /**
   * Register a new employee (Admin only)
   * 
   * @param {Object} userData - Employee registration data
   * @returns {Promise<Object>} Created employee data with generated credentials
   */
  registerEmployeeByAdmin: async (userData) => {
    const response = await api.post('/auth/admin/register/', userData);
    return response.data;
  },

  /**
   * Get employee by ID
   * 
   * @param {string} id - Employee ID
   * @returns {Promise<Object>} Employee data
   */
  getEmployee: async (id) => {
    const response = await api.get(`/auth/employees/${id}/`);
    return response.data;
  },

  /**
   * Update employee data
   * 
   * @param {string} id - Employee ID
   * @param {Object} userData - Updated employee data
   * @returns {Promise<Object>} Updated employee data
   */
  updateEmployee: async (id, userData) => {
    const response = await api.patch(`/auth/employees/${id}/`, userData);
    return response.data;
  },

  /**
   * Delete employee
   * 
   * @param {string} id - Employee ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  deleteEmployee: async (id) => {
    const response = await api.delete(`/auth/employees/${id}/`);
    return response.data;
  },

  /**
   * Reset employee password (Admin only)
   * Generates a new random password for the employee
   * 
   * @param {string} id - Employee ID
   * @returns {Promise<Object>} Response with new password
   */
  resetPassword: async (id) => {
    const response = await api.post(`/auth/employees/${id}/reset-password/`);
    return response.data;
  }
};

// ============================================================================
// TASK SERVICE
// ============================================================================
/**
 * Task management service
 * Handles task creation, assignment, updates, and retrieval
 */
export const taskService = {
  /**
   * Get tasks assigned to current user
   * 
   * @returns {Promise<Array>} List of user's tasks
   */
  getMyTasks: async () => {
    const response = await api.get('/tasks/my/');
    return response.data;
  },

  /**
   * Assign a new task
   * 
   * @param {Object} taskData - Task details (title, description, assignees, etc.)
   * @returns {Promise<Object>} Created task data
   */
  assignTask: async (taskData) => {
    const response = await api.post('/tasks/assign/', taskData);
    return response.data;
  },

  /**
   * Get all employees (for task assignment)
   * 
   * @returns {Promise<Array>} List of all employees
   */
  getAllEmployees: async () => {
    const response = await api.get('/auth/employees/');
    return response.data;
  },

  /**
   * Update task details
   * 
   * @param {string} id - Task ID
   * @param {Object} data - Updated task data
   * @returns {Promise<Object>} Updated task data
   */
  updateTask: async (id, data) => {
    const response = await api.patch(`/tasks/${id}/`, data);
    return response.data;
  },

  /**
   * Get single task by ID
   * 
   * @param {string} id - Task ID
   * @returns {Promise<Object>} Task data
   */
  getTask: async (id) => {
    const response = await api.get(`/tasks/${id}/`);
    return response.data;
  },

  /**
   * Get all tasks (Admin view)
   * 
   * @returns {Promise<Array>} List of all tasks
   */
  getAllTasks: async () => {
    const response = await api.get('/tasks/');
    return response.data;
  },

  /**
   * Delete a task
   * 
   * @param {string} id - Task ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  deleteTask: async (id) => {
    const response = await api.delete(`/tasks/${id}/`);
    return response.data;
  }
};

// ============================================================================
// ATTENDANCE SERVICE
// ============================================================================
/**
 * Attendance tracking service
 * Handles check-in, check-out, and attendance log retrieval
 */
export const attendanceService = {
  /**
   * Check in for work
   * 
   * @param {Object} data - Check-in data (location, notes, etc.)
   * @returns {Promise<Object>} Check-in confirmation
   */
  checkIn: async (data) => {
    const response = await api.post('/attendance/checkin/', data);
    return response.data;
  },

  /**
   * Check out from work
   * 
   * @param {Object} data - Check-out data (notes, etc.)
   * @returns {Promise<Object>} Check-out confirmation
   */
  checkOut: async (data) => {
    const response = await api.patch('/attendance/checkout/', data);
    return response.data;
  },

  /**
   * Get attendance logs for a specific date
   * 
   * @param {string} date - Date in YYYY-MM-DD format
   * @returns {Promise<Array>} Attendance logs for the date
   */
  getLogs: async (date) => {
    const response = await api.get('/attendance/logs/', { params: { date } });
    return response.data;
  },

  /**
   * Get current attendance status
   * Checks if user is currently checked in
   * 
   * @returns {Promise<Object>} Current attendance status
   */
  getStatus: async () => {
    const response = await api.get('/attendance/status/');
    return response.data;
  }
};

// ============================================================================
// PROJECT SERVICE
// ============================================================================
/**
 * Project management service
 * Handles project CRUD, member invitations, and project tasks
 */
export const projectService = {
  /**
   * Get all projects accessible to current user
   * 
   * @returns {Promise<Array>} List of projects
   */
  getProjects: async () => {
    const response = await api.get('/projects/projects/');
    return response.data;
  },

  /**
   * Get single project by ID
   * 
   * @param {string} id - Project ID
   * @returns {Promise<Object>} Project data
   */
  getProject: async (id) => {
    const response = await api.get(`/projects/projects/${id}/`);
    return response.data;
  },

  /**
   * Create a new project
   * 
   * @param {Object} data - Project details (name, description, etc.)
   * @returns {Promise<Object>} Created project data
   */
  createProject: async (data) => {
    const response = await api.post('/projects/projects/', data);
    return response.data;
  },

  /**
   * Invite member(s) to a project
   * Supports both single and bulk invitations
   * 
   * @param {string} projectId - Project ID
   * @param {Object} data - Invitation data (user_ids, role)
   * @returns {Promise<Object>} Invitation results
   */
  inviteMember: async (projectId, data) => {
    const response = await api.post(`/projects/projects/${projectId}/invite/`, data);
    return response.data;
  },

  /**
   * Get pending project invitations for current user
   * 
   * @returns {Promise<Array>} List of pending invitations
   */
  getInvitations: async () => {
    const response = await api.get('/projects/projects/invitations/');
    return response.data;
  },

  /**
   * Accept a project invitation
   * 
   * @param {string} id - Membership/invitation ID
   * @returns {Promise<Object>} Acceptance confirmation
   */
  acceptInvitation: async (id) => {
    const response = await api.post(`/projects/memberships/${id}/accept/`);
    return response.data;
  },

  /**
   * Reject a project invitation
   * 
   * @param {string} id - Membership/invitation ID
   * @returns {Promise<Object>} Rejection confirmation
   */
  rejectInvitation: async (id) => {
    const response = await api.post(`/projects/memberships/${id}/reject/`);
    return response.data;
  },

  /**
   * Get all tasks for a specific project
   * 
   * @param {string} id - Project ID
   * @returns {Promise<Array>} List of project tasks
   */
  getProjectTasks: async (id) => {
    const response = await api.get(`/projects/projects/${id}/tasks/`);
    return response.data;
  },

  /**
   * Create a new task within a project
   * 
   * @param {string} id - Project ID
   * @param {Object} taskData - Task details
   * @returns {Promise<Object>} Created task data
   */
  createProjectTask: async (id, taskData) => {
    const response = await api.post(`/projects/projects/${id}/tasks/`, taskData);
    return response.data;
  },

  /**
   * Update project details
   * 
   * @param {string} id - Project ID
   * @param {Object} data - Updated project data
   * @returns {Promise<Object>} Updated project data
   */
  updateProject: async (id, data) => {
    const response = await api.patch(`/projects/projects/${id}/`, data);
    return response.data;
  },

  /**
   * Delete a project
   * 
   * @param {string} id - Project ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  deleteProject: async (id) => {
    const response = await api.delete(`/projects/projects/${id}/`);
    return response.data;
  }
};

// ============================================================================
// TIME LOG SERVICE
// ============================================================================
/**
 * Time logging service
 * Handles employee time tracking and reporting
 */
export const timeLogService = {
  /**
   * Get time logs for current user
   * Optionally filter by date range
   * 
   * @param {string} dateFrom - Start date (YYYY-MM-DD)
   * @param {string} dateTo - End date (YYYY-MM-DD)
   * @returns {Promise<Object>} Time logs with summary statistics
   */
  getMyTimeLogs: async (dateFrom, dateTo) => {
    const params = {};
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    const response = await api.get('/tasks/timelogs/my/', { params });
    return response.data;
  },

  /**
   * Get all time logs (Admin view)
   * 
   * @returns {Promise<Array>} All time logs
   */
  getAllTimeLogs: async () => {
    const response = await api.get('/tasks/timelogs/');
    return response.data;
  },

  /**
   * Create a new time log entry
   * 
   * @param {Object} data - Time log data (task, hours, date, description)
   * @returns {Promise<Object>} Created time log
   */
  createTimeLog: async (data) => {
    const response = await api.post('/tasks/timelogs/', data);
    return response.data;
  },

  /**
   * Update an existing time log
   * 
   * @param {string} id - Time log ID
   * @param {Object} data - Updated time log data
   * @returns {Promise<Object>} Updated time log
   */
  updateTimeLog: async (id, data) => {
    const response = await api.patch(`/tasks/timelogs/${id}/`, data);
    return response.data;
  },

  /**
   * Delete a time log entry
   * 
   * @param {string} id - Time log ID
   * @returns {Promise<Object>} Deletion confirmation
   */
  deleteTimeLog: async (id) => {
    const response = await api.delete(`/tasks/timelogs/${id}/`);
    return response.data;
  }
};

// ============================================================================
// CHAT SERVICE
// ============================================================================
/**
 * Internal messaging service
 * Handles sending and retrieving chat messages
 */
export const chatService = {
  /**
   * Get chat messages
   * Supports filtering via query parameters
   * 
   * @param {Object} params - Query parameters (project_id, user_id, etc.)
   * @returns {Promise<Array>} List of messages
   */
  getMessages: async (params) => {
    const response = await api.get('/chat/messages/', { params });
    return response.data;
  },

  /**
   * Send a new message
   * 
   * @param {Object} data - Message data (content, recipient, etc.)
   * @returns {Promise<Object>} Sent message data
   */
  sendMessage: async (data) => {
    const response = await api.post('/chat/messages/', data);
    return response.data;
  }
};

// ============================================================================
// LEAVE SERVICE
// ============================================================================
/**
 * Leave management service
 * Handles leave requests, approvals, and tracking
 */
export const leaveService = {
  /**
   * Request a leave
   * 
   * @param {Object} data - Leave request data (start_date, end_date, reason, type)
   * @returns {Promise<Object>} Created leave request
   */
  requestLeave: async (data) => {
    const response = await api.post('/attendance/leaves/request/', data);
    return response.data;
  },

  /**
   * Get current user's leave requests
   * 
   * @returns {Promise<Array>} List of user's leave requests
   */
  getMyLeaves: async () => {
    const response = await api.get('/attendance/leaves/my/');
    return response.data;
  },

  /**
   * Get leave requests from subordinates (for managers/admins)
   * 
   * @returns {Promise<Array>} List of subordinate leave requests
   */
  getSubordinateLeaves: async () => {
    const response = await api.get('/attendance/leaves/subordinate/');
    return response.data;
  },

  /**
   * Approve or reject a leave request
   * 
   * @param {string} id - Leave request ID
   * @param {string} status - New status ('approved' or 'rejected')
   * @returns {Promise<Object>} Updated leave request
   */
  approveLeave: async (id, status) => {
    const response = await api.patch(`/attendance/leaves/approve/${id}/`, { status });
    return response.data;
  },

  /**
   * Get list of employees currently on leave
   * 
   * @returns {Promise<Array>} List of employees on leave today
   */
  getWhosOut: async () => {
    const response = await api.get('/attendance/leaves/whos-out/');
    return response.data;
  }
};

// ============================================================================
// NOTIFICATION SERVICE
// ============================================================================
/**
 * Notification management service
 * Handles user notifications and read status
 */
export const notificationService = {
  /**
   * Get all notifications for current user
   * 
   * @returns {Promise<Array>} List of notifications
   */
  getNotifications: async () => {
    const response = await api.get('/notifications/');
    return response.data;
  },

  /**
   * Get count of unread notifications
   * 
   * @returns {Promise<Object>} Unread count
   */
  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread_count/');
    return response.data;
  },

  /**
   * Mark a specific notification as read
   * 
   * @param {string} id - Notification ID
   * @returns {Promise<Object>} Updated notification
   */
  markAsRead: async (id) => {
    const response = await api.post(`/notifications/${id}/mark_as_read/`);
    return response.data;
  },

  /**
   * Mark all notifications as read
   * 
   * @returns {Promise<Object>} Confirmation
   */
  markAllAsRead: async () => {
    const response = await api.post('/notifications/mark_all_as_read/');
    return response.data;
  }
};
