import { API_BASE_URL } from "@/config/api";
import axios from "axios";

const getAuthHeaders = () => {
  const accessToken = localStorage.getItem("accessToken") || "";
  return {
    'Authorization': `Bearer ${accessToken}`,
  };
};

export async function downloadBulkUploadTemplate(): Promise<Blob> {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/users/bulk-upload/template?format=csv`, {
      headers: getAuthHeaders(),
      responseType: 'blob',
    });
    return response.data;
  } catch (error) {
    throw new Error('Failed to download template');
  }
}

export async function bulkUploadUsers(file: File): Promise<any> {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await axios.post(`${API_BASE_URL}/api/v1/users/bulk-upload`, formData, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error: any) {
    const status = error.response?.status;
    const message = error.response?.data?.message;

    if (status === 500 && message?.includes('value too long')) {
      throw new Error('Some error messages in your CSV are too long. Please check your data and try again.');
    } else if (status === 500) {
      throw new Error(message || 'Server error occurred during upload. Please check your CSV format and try again.');
    } else if (status === 400) {
      throw new Error(message || 'Invalid CSV format. Please check your file.');
    } else if (status === 401) {
      throw new Error('Unauthorized. Please check your access token.');
    } else {
      throw new Error(message || 'Upload failed');
    }
  }
}

export async function fetchBulkUploadJobs(): Promise<any> {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/users/bulk-upload/jobs`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error: any) {
    throw new Error(`Failed to fetch bulk upload jobs: ${error.response?.statusText || error.message}`);
  }
}

export async function fetchBulkUploadJobStatus(jobId: number): Promise<any> {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/users/bulk-upload/${jobId}/status`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error: any) {
    throw new Error(`Failed to fetch job status: ${error.response?.statusText || error.message}`);
  }
}

export async function fetchClientLogo(): Promise<string> {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/logo`, {
      headers: getAuthHeaders(),
    });
    return response.data.logoUrl;
  } catch (error: any) {
    throw new Error(`Failed to fetch client logo: ${error.response?.statusText || error.message}`);
  }
}

export async function fetchFinanceOverview(): Promise<any> {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/finance/admin/overview`, {
      headers: getAuthHeaders(),
    });
    return response.data;
  } catch (error: any) {
    throw new Error(`Failed to fetch finance overview: ${error.response?.statusText || error.message}`);
  }
}