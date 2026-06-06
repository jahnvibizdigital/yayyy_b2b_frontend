import { API_BASE_URL } from "@/config/api";

export interface DesignationCreateData {
  name: string;
}

export interface DesignationUpdateData {
  name: string;
}

export const fetchDesignations = async (accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/designations`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch designations');
  }
  
  const data = await response.json();
  // Return the full paginated response object
  return data;
};

export const createDesignation = async (data: DesignationCreateData, accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/designations`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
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
      throw new Error(errorData.message || errorData.error || 'Failed to create designation');
    } catch (parseError) {
      // If JSON parsing fails, use the text response or generic message
      throw new Error(responseText || 'Failed to create designation');
    }
  }

  return response.json();
};

export const updateDesignation = async (id: string, data: DesignationUpdateData, accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/designations/${id}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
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
      throw new Error(errorData.message || errorData.error || 'Failed to update designation');
    } catch (parseError) {
      // If JSON parsing fails, use the text response or generic message
      throw new Error(responseText || 'Failed to update designation');
    }
  }

  return response.json();
};

export const deleteDesignation = async (id: string, accessToken: string) => {
  const response = await fetch(`${API_BASE_URL}/api/v1/designations/${id}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Failed to delete designation`);
  }

  // Handle text response instead of JSON
  const responseText = await response.text();
  return; // Don't try to parse as JSON since it's just a success message
};
