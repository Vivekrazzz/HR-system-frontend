/**
 * Utility Functions Module
 * 
 * This module provides common utility functions used throughout the application.
 * Includes CSS class manipulation and URL handling utilities.
 */

import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// ============================================================================
// CSS UTILITIES
// ============================================================================

/**
 * Merge and deduplicate Tailwind CSS classes
 * 
 * This function combines multiple class names and intelligently merges
 * Tailwind CSS classes, removing conflicts and duplicates. It's commonly
 * used with conditional classes in React components.
 * 
 * @param {...any} inputs - Class names (strings, objects, arrays)
 * @returns {string} Merged and deduplicated class string
 * 
 * @example
 * cn('px-2 py-1', 'px-4') // Returns: 'py-1 px-4' (px-4 overrides px-2)
 * cn('text-red-500', condition && 'text-blue-500') // Conditional classes
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

// ============================================================================
// URL UTILITIES
// ============================================================================

/**
 * Get full URL for avatar image
 * 
 * Converts avatar paths to complete URLs for display. Handles three cases:
 * 1. Null/undefined paths - returns null
 * 2. Absolute URLs (starting with http) - returns as-is
 * 3. Relative paths - prepends backend server URL
 * 
 * @param {string|null} avatarPath - Avatar file path or URL
 * @returns {string|null} Complete avatar URL or null
 * 
 * @example
 * getAvatarUrl(null) // Returns: null
 * getAvatarUrl('http://example.com/avatar.jpg') // Returns: 'http://example.com/avatar.jpg'
 * getAvatarUrl('/media/avatars/user.jpg') // Returns: 'http://127.0.0.1:8000/media/avatars/user.jpg'
 */
export function getAvatarUrl(avatarPath) {
  // Return null if no path provided
  if (!avatarPath) return null;
  
  // If already a complete URL, return as-is
  if (avatarPath.startsWith("http")) return avatarPath;
  
  // Otherwise, prepend backend server URL
  const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";
  return `${backendUrl}${avatarPath}`;
}

