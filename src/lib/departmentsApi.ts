import { API_BASE_URL } from "@/config/api";

export interface CreateDepartmentData {
  name: string;
}

export interface UpdateDepartmentData {
  name: string;
}

export const fetchDepartments = async (accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/departments`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch departments: ${response.statusText}`);
  }

  const data = await response.json();
  // Return the full paginated response object
  return data;
};

export const createDepartment = async (data: CreateDepartmentData, accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/departments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const responseText = await response.text();
    try {
      const errorData = JSON.parse(responseText);
      // Handle detailed error responses with validation details
      if (errorData.details && Array.isArray(errorData.details) && errorData.details.length > 0) {
        throw new Error(errorData.details[0]); // Show first validation error
      }
      throw new Error(errorData.message || errorData.error || 'Failed to create department');
    } catch (parseError) {
      // If JSON parsing fails, use the text response or generic message
      throw new Error(responseText || 'Failed to create department');
    }
  }

  return response.json();
};

export const updateDepartment = async (id: string, data: UpdateDepartmentData, accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/departments/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const responseText = await response.text();
    try {
      const errorData = JSON.parse(responseText);
      // Handle detailed error responses with validation details
      if (errorData.details && Array.isArray(errorData.details) && errorData.details.length > 0) {
        throw new Error(errorData.details[0]); // Show first validation error
      }
      throw new Error(errorData.message || errorData.error || 'Failed to update department');
    } catch (parseError) {
      // If JSON parsing fails, use the text response or generic message
      throw new Error(responseText || 'Failed to update department');
    }
  }

  return response.json();
};

export const deleteDepartment = async (id: string, accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/departments/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to delete department`);
  }

  // Handle text response instead of JSON
  const responseText = await response.text();
  return; // Don't try to parse as JSON since it's just a success message
};
