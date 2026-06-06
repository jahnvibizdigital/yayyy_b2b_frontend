import axios from "axios";
import { API_BASE_URL } from "@/config/api";

export interface SubscriptionUsage {
  userId: number;
  userName: string;
  email: string;
  userStatus: "ACTIVE" | "INACTIVE" | "DELETED";
  activationDate: string | null;
  deactivationDate: string | null;
  activeDaysInWindow: number;
}

export interface PaginatedResponse {
  content: SubscriptionUsage[];
  totalElements: number;
  totalPages: number;
  size: number;
  page: number;
}

export interface FetchSubscriptionsParams {
  tenantId: string;
  fromDate: string;
  toDate: string;
  page: number;
  size: number;
  status?: "ACTIVE" | "INACTIVE" | "DELETED" | "";
  token: string;
  query?: string;
}

export async function fetchSubscriptionUsage(
  params: FetchSubscriptionsParams
): Promise<PaginatedResponse> {
  const { tenantId, fromDate, toDate, page, size, status, token } = params;

  const response = await axios.get<PaginatedResponse>(
    `${API_BASE_URL}/api/v1/subscription-usage/${tenantId}`,
    {
      params: {
        from: fromDate,
        to: toDate,
        page,
        size,
        status: status || "",
      },
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  return response.data;
}

export async function searchSubscriptionUsage(
  params: FetchSubscriptionsParams
): Promise<PaginatedResponse> {
  const { tenantId, fromDate, toDate, page, size, status, token, query } = params;

  const response = await axios.get<PaginatedResponse>(
    `${API_BASE_URL}/api/v1/subscription-usage/${tenantId}/search`,
    {
      params: {
        from: fromDate,
        to: toDate,
        query: query || "",
        status: status || "",
        page,
        size,
      },
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  return response.data;
}
