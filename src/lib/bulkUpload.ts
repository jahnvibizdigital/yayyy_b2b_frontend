import { API_BASE_URL } from '@/config/api';
import axios from 'axios';

// Types
// Define possible job states
export type JobState = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface UploadResult {
  rowNumber: number;
  email: string;
  success: boolean;
  errorMessage?: string;
}

export interface Job {
  jobId: number;
  createdAt: string;
  fileName?: string;
  status?: JobStatus;
}

export interface JobStatus {
  jobId: number;
  status: JobState;
  totalRecords?: number;
  processedRecords?: number;
  failedRecords?: number;
  successRecords?: number;
  message?: string;
  createdAt?: string;
  updatedAt?: string;
  errorDetails?: Array<{
    row: number;
    error: string;
  }>;
  results?: UploadResult[];
}

export interface BulkUploadResponse {
  success: boolean;
  message: string;
  jobId?: number;
  data?: any;
}

function getAuthHeaders(contentType?: string) {
  const token = localStorage.getItem('accessToken') || '';
  const headers: Record<string, string> = {
    'Authorization': `Bearer ${token}`,
  };
  if (contentType) headers['Content-Type'] = contentType;
  return headers;
}

/**
 * Download the CSV or Excel template for bulk upload
 * @returns Blob containing the template
 */
export async function downloadBulkUploadTemplate(format: 'csv' | 'xlsx'): Promise<Blob> {
  const response = await axios.get(
    `${API_BASE_URL}/api/v1/users/bulk-upload/template?format=${format}`,
    {
      responseType: 'blob',
      headers: getAuthHeaders(),
    }
  );
  return response.data;
}

/**
 * Upload CSV file for bulk user creation
 * @param file - CSV file to upload
 * @param tenantId - Tenant ID for the upload
 * @returns Response data from the upload
 */
export async function bulkUploadUsers(
  file: File,
  tenantId: number | null
): Promise<BulkUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await axios.post(
    `${API_BASE_URL}/api/v1/users/bulk-upload?tenantId=${tenantId}`,
    formData,
    {
      headers: getAuthHeaders('multipart/form-data'),
    }
  );
  return response.data;
}

/**
 * Fetch all bulk upload jobs for a tenant
 * @param tenantId - Tenant ID to fetch jobs for
 * @returns Array of job objects or job IDs
 */
export async function fetchBulkUploadJobs(tenantId: number | null): Promise<Job[]> {
  const response = await axios.get(
    `${API_BASE_URL}/api/v1/users/bulk-upload/jobs?tenantId=${tenantId}`,
    { headers: getAuthHeaders() }
  );
  const data = response.data;
  if (Array.isArray(data) && data.every(item => typeof item === 'number')) {
    return data.map((jobId: number) => ({
      jobId,
      createdAt: new Date().toISOString(), // Placeholder date
    }));
  }
  if (Array.isArray(data)) return data;
  if (data.jobs && Array.isArray(data.jobs)) return data.jobs;
  return [];
}

/**
 * Fetch status of a specific bulk upload job
 * @param jobId - Job ID to fetch status for
 * @param tenantId - Tenant ID
 * @returns Job status details
 */
export async function fetchBulkUploadJobStatus(
  jobId: number,
  tenantId: number | null
): Promise<JobStatus> {
  const response = await axios.get(
    `${API_BASE_URL}/api/v1/users/bulk-upload/${jobId}/status?tenantId=${tenantId}`,
    { headers: getAuthHeaders() }
  );
  return response.data;
}









