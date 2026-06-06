import axios, { AxiosError } from "axios";
import { API_BASE_URL } from "@/config/api";
import { Announcement, CreateAnnouncementRequest, UpdateAnnouncementRequest } from "@/types/announcement";

const getAuthHeaders = (accessToken: string) => ({
  "Authorization": `Bearer ${accessToken}`,
  "Content-Type": "application/json",
});

const handleApiError = (error: unknown, defaultMessage: string): never => {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string; error?: string; details?: string[] }>;
    const errorData = axiosError.response?.data;
    
    if (errorData?.details && Array.isArray(errorData.details) && errorData.details.length > 0) {
      throw new Error(errorData.details[0]);
    }
    
    if (errorData?.message || errorData?.error) {
      throw new Error(errorData.message || errorData.error);
    }
    
    throw new Error(axiosError.message || defaultMessage);
  }
  
  throw new Error(defaultMessage);
};

export async function fetchAnnouncements(accessToken: string): Promise<Announcement[]> {
  try {
    const response = await axios.get<Announcement[]>(
      `${API_BASE_URL}/api/v1/announcements`,
      { headers: getAuthHeaders(accessToken) }
    );
    return response.data;
  } catch (error) {
    return handleApiError(error, "Failed to fetch announcements");
  }
}

export async function createAnnouncement(data: CreateAnnouncementRequest, accessToken: string): Promise<Announcement> {
  try {
    const response = await axios.post<Announcement>(
      `${API_BASE_URL}/api/v1/announcements`,
      data,
      { headers: getAuthHeaders(accessToken) }
    );
    return response.data;
  } catch (error) {
    return handleApiError(error, "Failed to create announcement");
  }
}

export async function updateAnnouncement(id: number, data: UpdateAnnouncementRequest, accessToken: string): Promise<Announcement> {
  try {
    const response = await axios.put<Announcement>(
      `${API_BASE_URL}/api/v1/announcements/${id}`,
      data,
      { headers: getAuthHeaders(accessToken) }
    );
    return response.data;
  } catch (error) {
    return handleApiError(error, "Failed to update announcement");
  }
}

export async function deleteAnnouncement(id: number, accessToken: string): Promise<void> {
  try {
    await axios.delete(
      `${API_BASE_URL}/api/v1/announcements/${id}`,
      { headers: getAuthHeaders(accessToken) }
    );
  } catch (error) {
    return handleApiError(error, "Failed to delete announcement");
  }
}
