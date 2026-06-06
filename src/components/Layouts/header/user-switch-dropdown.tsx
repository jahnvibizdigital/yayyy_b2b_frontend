import { API_BASE_URL } from '@/config/api';
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface Role {
  id: string;
  name: string;
  permissions?: string[];
}

const UserSwitchDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });

  useEffect(() => {
    const storedRoles = localStorage.getItem('roles');
    const currentRole = localStorage.getItem('activeRole');
    
    if (storedRoles) {
      try {
        const parsedRoles = JSON.parse(storedRoles);
        const roleObjects = parsedRoles.map((role: string) => ({
          id: role,
          name: role === 'CLIENT_ADMIN' ? 'Administrator' : role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (l: string) => l.toUpperCase())
        }));
        setRoles(roleObjects);
        
        if (currentRole) {
          // Clean the currentRole to handle potential whitespace or encoding issues
          const cleanedCurrentRole = currentRole.trim().replace(/^"|"$/g, '');
          const current = roleObjects.find((role: Role) => role.id === cleanedCurrentRole);
          setSelectedRole(current || roleObjects[0]);
        } else if (roleObjects.length > 0) {
          setSelectedRole(roleObjects[0]);
          localStorage.setItem('activeRole', roleObjects[0].id);
        }
      } catch (error) {
        console.error('Error parsing roles from localStorage:', error);
      }
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + window.scrollY + 12,
        left: rect.right + window.scrollX - 288, // 288px = w-72 width
        width: rect.width
      });
    }
  }, [isOpen]);

  useEffect(() => {
    const handleScroll = () => {
      if (isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('scroll', handleScroll, true);
    return () => window.removeEventListener('scroll', handleScroll, true);
  }, [isOpen]);

  const handleRoleSwitch = async (role: Role) => {
    setIsLoading(true);
    setError('');
    
    try {
      let refreshToken = localStorage.getItem('refreshToken');
      
      if (refreshToken) {
        refreshToken = refreshToken.replace(/^"|"$/g, '').replace(/\\"/g, '"');
      }

      if (!refreshToken) {
        throw new Error('No refresh token found. Please log in again.');
      }

      const response = await fetch(`${API_BASE_URL}/api/v1/auth/switch-role`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: role.id,
          refreshToken: refreshToken
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      localStorage.removeItem('accessToken');
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('activeRole', data.activeRole);
      localStorage.setItem('roles', JSON.stringify(data.roles));
      localStorage.setItem('userId', data.userId.toString());
      localStorage.setItem('tenantId', data.tenantId.toString());
      localStorage.setItem('expiresIn', data.expiresIn.toString());
      localStorage.setItem('mustChangePin', data.mustChangePin.toString());
      
      setSelectedRole(role);
      setIsOpen(false);
      window.dispatchEvent(new CustomEvent('roleChanged', { detail: role }));
      
      window.location.href = '/';
    } catch (error) {
      console.error('Error switching role:', error);
      if (error instanceof Error) {
        if (error.name === 'TimeoutError') {
          setError('Request timed out. Please check your connection and try again.');
        } else if (error.message.includes('Failed to fetch')) {
          setError('Network error. Please check your internet connection and try again.');
        } else {
          setError(error.message);
        }
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!roles.length) {
    return null;
  }

  const dropdownContent = isOpen && (
    <div
      ref={dropdownRef}
      className="fixed z-[9999]"
      style={{
        top: `${dropdownPosition.top}px`,
        left: `${dropdownPosition.left}px`,
        width: '288px'
      }}
    >
      <div
        className={`
          w-full origin-top-right transform transition-all duration-300 ease-out
          ${
            isOpen
              ? 'scale-100 opacity-100 translate-y-0'
              : 'scale-95 opacity-0 -translate-y-2'
          }
        `}
      >
        <div className="rounded-3xl bg-white dark:bg-slate-800 shadow-2xl ring-1 ring-black/5 dark:ring-white/5 backdrop-blur-xl border border-slate-200/50 dark:border-slate-600/50">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Switch Role</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Choose your active role</p>
          </div>
          
          <div className="py-2 max-h-80 overflow-y-auto">
            {roles.map((role, index) => (
              <button
                key={role.id || `role-${index}`}
                disabled={isLoading}
                className={`
                  group relative w-full px-6 py-4 text-left transition-all duration-200 ease-out
                  hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-50 
                  dark:hover:from-blue-900/30 dark:hover:to-blue-900/30
                  focus:outline-none focus:bg-gradient-to-r focus:from-blue-50 focus:to-blue-50
                  dark:focus:from-blue-900/30 dark:focus:to-blue-900/30
                  ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
                  ${
                    selectedRole?.id === role.id
                      ? 'bg-gradient-to-r from-blue-50 to-blue-50 dark:from-blue-900/30 dark:to-blue-900/30 border-l-4 border-blue-500'
                      : 'border-l-4 border-transparent'
                  }
                `}
                onClick={() => !isLoading && handleRoleSwitch(role)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`
                      flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-bold shadow-md
                      transition-all duration-200 group-hover:scale-110
                      ${
                        selectedRole?.id === role.id
                          ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'
                          : 'bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-600 dark:to-slate-500 text-slate-600 dark:text-slate-200 group-hover:from-blue-400 group-hover:to-blue-500 group-hover:text-white'
                      }
                    `}>
                      {role.name.charAt(0).toUpperCase()}
                    </div>
                    
                    <div>
                      <p className={`
                        font-semibold transition-colors duration-200
                        ${
                          selectedRole?.id === role.id
                            ? 'text-blue-900 dark:text-blue-200'
                            : 'text-slate-800 dark:text-slate-200 group-hover:text-blue-800 dark:group-hover:text-blue-300'
                        }
                      `}>
                        {role.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {selectedRole?.id === role.id ? 'Current role' : 'Click to switch'}
                      </p>
                    </div>
                  </div>
                  
                  {selectedRole?.id === role.id && (
                    <div className="flex items-center space-x-2">
                      <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse"></div>
                      <svg
                        className="h-5 w-5 text-blue-600 dark:text-blue-400"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative inline-block text-left">
      {error && (
        <div className="absolute top-full left-0 right-0 mt-2 p-3 bg-red-50 dark:bg-red-900 border border-red-200 dark:border-red-700 rounded-lg text-sm text-red-700 dark:text-red-200 z-[10002]">
          {error}
          <button 
            onClick={() => setError('')}
            className="ml-2 text-red-500 dark:text-red-300 hover:text-red-700 dark:hover:text-red-100"
          >
            ×
          </button>
        </div>
      )}

      <button
        ref={buttonRef}
        type="button"
        disabled={isLoading}
        className={`
          group relative inline-flex items-center justify-between min-w-[200px] 
          rounded-2xl border-0 bg-gradient-to-r from-slate-50 to-slate-100 
          dark:from-slate-800 dark:to-slate-700
          px-6 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-lg 
          transition-all duration-300 ease-out hover:shadow-xl 
          hover:scale-[1.02] hover:from-white hover:to-slate-50 
          dark:hover:from-slate-700 dark:hover:to-slate-600
          focus:outline-none focus:ring-4 focus:ring-blue-500/20 
          focus:shadow-xl backdrop-blur-sm
          ${isOpen ? 'shadow-xl scale-[1.02] from-white to-slate-50 dark:from-slate-700 dark:to-slate-600 ring-4 ring-blue-500/20' : ''}
          ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onClick={() => !isLoading && setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <div className="flex items-center space-x-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 text-white text-xs font-bold shadow-md">
            {isLoading ? (
              <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              selectedRole?.name.charAt(0).toUpperCase() || 'R'
            )}
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{selectedRole?.name || 'Select Role'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{isLoading ? 'Switching...' : 'Switch role'}</p>
          </div>
        </div>
        
        <svg
          className={`h-4 w-4 text-slate-500 dark:text-slate-400 transition-transform duration-300 ease-out ${
            isOpen ? 'rotate-180' : ''
          }`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {typeof document !== 'undefined' && createPortal(dropdownContent, document.body)}
    </div>
  );
};

export default UserSwitchDropdown;
