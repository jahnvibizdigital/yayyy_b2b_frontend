import axios from "axios";
import { API_BASE_URL } from "@/config/api";

interface PointsHistoryItem {
  id: number;
  createdBy: number;
  creatorName: string;
  userId: number;
  amount: number;
  status: string;
  createdAt: string;
  comment: string;
}

interface PointsHistoryResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: PointsHistoryItem[];
}

export const fetchPointsHistory = async (
  token: string,
  managerId: string,
  page: number = 0,
  size: number = 10,
): Promise<PointsHistoryResponse> => {
  const response = await axios.get<PointsHistoryResponse>(
    `${API_BASE_URL}/api/v1/allocate-points/requests/${managerId}`,
    {
      params: { page, size },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data;
};

export const uploadCsvPointsAllocation = async (
  token: string,
  file: File,
): Promise<any> => {
  const formData = new FormData();
  formData.append("file", file);

  try {
    const response = await axios.post(
      `${API_BASE_URL}/api/v1/allocate-points/upload-bulk`,
      formData,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      // Extract error message from response
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to upload CSV file";
      throw new Error(errorMessage);
    }
    throw error;
  }
};
