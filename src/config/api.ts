// config/api.ts
/**
 * API Base URL Configuration
 * Reads from NEXT_PUBLIC_API_BASE_URL environment variable
 * Falls back to production URL if not set
 */

const DEFAULT_API_URL = "https://devbe.rewardon.co";

/**
 * Get API base URL from environment or fallback
 */
export function getApiBaseUrl(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL || DEFAULT_API_URL;
  
  // Only log in development
  if (process.env.NODE_ENV === 'development') {
    console.log('🔗 API Base URL:', apiUrl);
  }
  
  return apiUrl;
}

export const API_BASE_URL = getApiBaseUrl();
