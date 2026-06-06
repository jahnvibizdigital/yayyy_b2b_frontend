import { API_BASE_URL } from '@/config/api';
import axios from 'axios';

export interface BudgetHistoryItem {
  id: number;
  createdBy: number;
  managerId: number;
  amount: number;
  status: string;
  createdAt: string;
  comment: string;
  pendingApprovals: number;
  approverId1: number | null;
  approverId2: number | null;
}

export interface PaginatedBudgetHistoryResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: BudgetHistoryItem[];
}

export interface BudgetApprovalRequest {
  action: "APPROVED" | "REJECT";
  comment: string;
}

export const getBudgetHistoryByManagerId = async (
  managerId: number,
  page: number = 0,
  size: number = 10
): Promise<PaginatedBudgetHistoryResponse> => {
  const token = localStorage.getItem("accessToken") || "";
  const response = await axios.get<PaginatedBudgetHistoryResponse>(
    `${API_BASE_URL}/api/v1/budget/history/${managerId}`,
    {
      params: { page, size },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

export const getAllBudgetHistory = async (
  page: number = 0,
  size: number = 10
): Promise<PaginatedBudgetHistoryResponse> => {
  const token = localStorage.getItem("accessToken") || "";
  const response = await axios.get<PaginatedBudgetHistoryResponse>(
    `${API_BASE_URL}/api/v1/budget/history`,
    {
      params: { page, size },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );
  return response.data;
};

export const approveBudget = async (
  budgetId: number,
  data: BudgetApprovalRequest
): Promise<void> => {
  const token = localStorage.getItem("accessToken") || "";
  await axios.post(
    `${API_BASE_URL}/api/v1/budget/${budgetId}/approve`,
    data,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );
};
