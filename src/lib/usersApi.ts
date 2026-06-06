import { User } from "@/types/user";
import { API_BASE_URL } from "@/config/api";
import axios from 'axios';

// Fetch all users
export const fetchUsers = async (accessToken: string, currentPage: number, size: number): Promise<User[]> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/users`, {
    params: { page: currentPage, size },
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

export const fetchAllUsers = async (): Promise<User[]> => {
  const accessToken = localStorage.getItem("accessToken") || "";
  const response = await axios.get(`${API_BASE_URL}/api/v1/users`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

// Fetch a specific user by ID
export const fetchUserById = async (userId: string, accessToken: string): Promise<User> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/users/${userId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

export const fetchUserInfo = async (accessToken: string): Promise<User> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/users/info`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

// Create a new user
export const createUser = async (userData: any, accessToken: string): Promise<User> => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/users`, userData, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

// Update an existing user
export const updateUser = async (userId: string, userData: User, accessToken: string): Promise<User> => {
  const response = await axios.put(`${API_BASE_URL}/api/v1/users/${userId}`, userData, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

// Update user status
export const updateUserStatus = async (userId: string, status: string, accessToken: string): Promise<void> => {
  await axios.post(`${API_BASE_URL}/api/v1/users/${userId}/status`, { status }, {
    params: { status },
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
};

// Delete a user
export const deleteUser = async (userId: string, accessToken: string): Promise<void> => {
  await axios.delete(`${API_BASE_URL}/api/v1/users/${userId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
};

// Fetch deleted users
export const fetchDeletedUsers = async (accessToken: string, currentPage: number, pageSize: number): Promise<User[]> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/users/deleted`, {
    params: { page: currentPage, size: pageSize },
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

// restore a user
export const restoreUser = async (userId: string, accessToken: string): Promise<void> => {
  await axios.post(`${API_BASE_URL}/api/v1/users/${userId}/restore`, null, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });
};

// Upload CSV for bulk points allocation
export const uploadPointsAllocationCsv = async (file: File, accessToken: string): Promise<any> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await axios.post(`${API_BASE_URL}/api/v1/allocate-points/upload-bulk`, formData, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

// Fetch managers
export const fetchManagers = async (accessToken: string, currentPage: number = 0, size: number = 100): Promise<User[]> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/users/filter`, {
    params: { role: 'MANAGER', page: currentPage, size },
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  return response.data;
};