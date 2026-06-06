import axios, { AxiosError } from "axios";
import { API_BASE_URL } from "@/config/api";

export interface Badge {
  id: number;
  name: string;
  image: string | null;
  tenantId: number;
  expiryDate: string;
  createdAt: string;
  isAdminOnly: boolean;
  isPeerToPeer: boolean;
}

export interface PaginatedBadgesResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: Badge[];
}

export interface AssignBadgeRequest {
  recipientIds: number[];
  badgeId: number;
  points: number;
  message: string;
}

const getAuthHeaders = () => {
  const token = localStorage.getItem("accessToken");
  return {
    Authorization: `Bearer ${token}`,
  };
};

const handleApiError = (error: unknown): never => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string; error?: string }>;
    const errorMessage = 
      axiosError.response?.data?.message || 
      axiosError.response?.data?.error || 
      axiosError.message || 
      "An unexpected error occurred";
    throw new Error(errorMessage);
  }
  throw new Error("An unexpected error occurred");
};

export async function fetchBadges(page: number = 0, size: number = 10): Promise<PaginatedBadgesResponse> {
  try {
    const response = await axios.get<PaginatedBadgesResponse>(
      `${API_BASE_URL}/api/v1/badges`,
      {
        params: { page, size },
        headers: getAuthHeaders(),
      }
    );
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
}

export const createBadge = async (formData: FormData): Promise<void> => {
  try {
    await axios.post(`${API_BASE_URL}/api/v1/badges`, formData, {
      headers: getAuthHeaders(),
    });
  } catch (error) {
    handleApiError(error);
  }
};

export const updateBadge = async (id: number, formData: FormData): Promise<void> => {
  try {
    await axios.put(`${API_BASE_URL}/api/v1/badges/${id}`, formData, {
      headers: getAuthHeaders(),
    });
  } catch (error) {
    handleApiError(error);
  }
};

export const deleteBadge = async (id: number): Promise<void> => {
  try {
    await axios.delete(`${API_BASE_URL}/api/v1/badges/${id}`, {
      headers: getAuthHeaders(),
    });
  } catch (error) {
    handleApiError(error);
  }
};

export const assignBadge = async (data: AssignBadgeRequest): Promise<void> => {
  try {
    await axios.post(`${API_BASE_URL}/api/v1/assign-badge`, data, {
      headers: getAuthHeaders(),
    });
  } catch (error) {
    handleApiError(error);
  }
};
