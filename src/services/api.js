/**
 * API Configuration Module
 * 
 * This module configures axios for making HTTP requests to the backend API.
 * It includes request/response interceptors for authentication and error handling.
 */

import axios from "axios";

// ============================================================================
// API INSTANCE CREATION
// ============================================================================
/**
 * Create axios instance with base configuration
 * Base URL points to the Django backend API
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api",
});


// ============================================================================
// REQUEST INTERCEPTOR
// ============================================================================
/**
 * Intercept all outgoing requests to add authentication token
 * 
 * This interceptor automatically attaches the JWT token from localStorage
 * to the Authorization header of every request, enabling authenticated API calls.
 */
api.interceptors.request.use((config) => {
  // Retrieve JWT token from localStorage
  const token = localStorage.getItem("token");
  
  // If token exists, add it to the Authorization header
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  return config;
});

// ============================================================================
// RESPONSE INTERCEPTOR
// ============================================================================
/**
 * Intercept all incoming responses to handle authentication errors
 * 
 * This interceptor catches 401 Unauthorized responses and automatically
 * logs out the user by clearing localStorage and redirecting to login page.
 */
api.interceptors.response.use(
  // On successful response, pass it through unchanged
  (response) => response,
  
  // On error response, check for authentication issues
  (error) => {
    // If response is 401 Unauthorized, user session has expired
    if (error.response && error.response.status === 401) {
      // Clear all stored authentication data
      localStorage.clear();
      
      // Trigger storage event to notify other components
      window.dispatchEvent(new Event('storage'));
      
      // Redirect to login page
      window.location.href = "/";
    }
    
    // Reject the promise to allow error handling in calling code
    return Promise.reject(error);
  }
);

// ============================================================================
// EXPORT
// ============================================================================
export default api;
