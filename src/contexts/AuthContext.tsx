"use client";
import { API_BASE_URL } from '@/config/api';
import axios from 'axios';
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

interface AuthContextType {
  isAuthenticated: boolean;
  accessToken: string | null;
  user: any;
  userId: any;
  mustChangePin: boolean;
  roles: string[];
  login: (email: string, pin: string) => Promise<{ success: boolean; mustChangePin?: boolean }>;
  requestPinReset: (email: string) => Promise<{ success: boolean; message?: string }>;
  confirmPinReset: (token: string, newPin: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [mustChangePin, setMustChangePin] = useState(false);
  const [roles, setRoles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const IDLE_TIMEOUT = 15 * 60 * 1000; // 15 minutes in milliseconds

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    const changePinFlag = localStorage.getItem('mustChangePin');
    const storedRoles = localStorage.getItem('roles');

    if (token) {
      setAccessToken(token);
      setIsAuthenticated(true);
      setMustChangePin(changePinFlag === 'true');
      
      if (storedRoles) {
        try {
          setRoles(JSON.parse(storedRoles));
        } catch (error) {
          console.error('Error parsing roles from localStorage:', error);
          setRoles([]);
        }
      }

      setupAxiosInterceptors();
      setupIdleTimeout();
    }
    setLoading(false);

    return () => {
      clearIdleTimeout();
      removeActivityListeners();
    };
  }, []);

  const setupIdleTimeout = () => {
    // Reset idle timer on user activity
    const resetIdleTimer = () => {
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
      }
      
      if (isAuthenticated) {
        idleTimerRef.current = setTimeout(() => {
          console.log('User has been idle, logging out...');
          logout();
        }, IDLE_TIMEOUT);
      }
    };

    // Add activity listeners
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      window.addEventListener(event, resetIdleTimer);
    });

    // Start the initial timer
    resetIdleTimer();
  };

  const clearIdleTimeout = () => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  };

  const removeActivityListeners = () => {
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      window.removeEventListener(event, () => {});
    });
  };

  const setupAxiosInterceptors = () => {
    // Request interceptor to add auth header
    axios.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token expiration
    axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          console.log('Token expired, logging out...');
          logout();
        }
        
        return Promise.reject(error);
      }
    );
  };

  const login = async (email: string, pin: string): Promise<{ success: boolean; mustChangePin?: boolean }> => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/login`, {
        email,
        pin
      });

      const data = response.data;
      
      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('userId', data.userId);
        localStorage.setItem('tenantId', data.tenantId);
        
        // Store roles in localStorage
        const userRoles = data.roles || [];
        localStorage.setItem('roles', JSON.stringify(userRoles));
        localStorage.setItem('refreshToken', JSON.stringify(data.refreshToken));
        localStorage.setItem('activeRole', JSON.stringify(data.activeRole));
        
        setAccessToken(data.accessToken);
        setUser(data.user);
        setUserId(data.userId);
        setRoles(userRoles);
        setIsAuthenticated(true);

        const mustChangePinFlag = data.mustChangePin || false;
        setMustChangePin(mustChangePinFlag);
        localStorage.setItem('mustChangePin', String(mustChangePinFlag));

        setupAxiosInterceptors();
        setupIdleTimeout();

        return { success: true, mustChangePin: mustChangePinFlag };
      }
      
      return { success: false };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false };
    }
  };

  const requestPinReset = async (email: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await axios.post(`${API_BASE_URL}/api/v1/auth/pin-reset/request`, {
        email
      });

      return { success: true, message: "PIN reset instructions have been sent to your email" };
    } catch (error) {
      console.error('Pin reset error:', error);
      return { success: false, message: "Failed to send reset instructions. Please try again." };
    }
  };

  const confirmPinReset = async (token: string, newPin: string): Promise<{ success: boolean; message?: string }> => {
    try {
      await axios.post(`${API_BASE_URL}/api/v1/auth/pin-reset/confirm`, {
        token,
        newPin
      });

      return { success: true, message: "PIN reset successfully" };
    } catch (error: any) {
      console.error('Pin reset confirmation error:', error);
      const errorMessage = error.response?.data?.message || "Failed to reset PIN. The token may be invalid or expired.";
      return { success: false, message: errorMessage };
    }
  };

  const logout = () => {
    clearIdleTimeout();
    removeActivityListeners();
    
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('activeRole');
    localStorage.removeItem('mustChangePin');
    localStorage.removeItem('roles');
    localStorage.removeItem('userId');
    localStorage.removeItem('tenantId');
    setAccessToken(null);
    setUser(null);
    setUserId(null);
    setMustChangePin(false);
    setRoles([]);
    setIsAuthenticated(false);
    
    // Clear axios interceptors
    axios.interceptors.request.clear();
    axios.interceptors.response.clear();
    
    // Navigate to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider value={{
      isAuthenticated,
      accessToken,
      user,
      login,
      requestPinReset,
      confirmPinReset,
      logout,
      loading,
      userId,
      mustChangePin,
      roles,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
