import axios from 'axios';
import { API_BASE_URL } from '@/config/api';

export interface CashoutConfigResponse {
  id: number;
  tenantId: number;
  gstPercentage: number;
  chargesPercentage: number;
  conversionRate?: number;
  createdAt: string;
  updatedAt: string;
}

export async function getCashoutPercentages(
  tenantId: number
): Promise<CashoutConfigResponse> {
  const accessToken = localStorage.getItem('accessToken');

  if (!accessToken) {
    throw new Error('AUTH_NOT_READY');
  }

  const response = await axios.get(
    `${API_BASE_URL}/api/v1/percentages/${tenantId}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data;
}

export async function setCashoutPercentages(
  tenantId: number,
  gstPercentage: number,
  chargesPercentage: number,
  conversionRate: number
): Promise<CashoutConfigResponse> {
  const accessToken = localStorage.getItem('accessToken');
  const response = await axios.post(
    `${API_BASE_URL}/api/v1/percentages/${tenantId}`,
    {
      gstPercentage,
      chargesPercentage,
      conversionRate,
    },
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
}
