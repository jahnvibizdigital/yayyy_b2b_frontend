import axios from 'axios';
import { API_BASE_URL } from "@/config/api";

interface AccountDetails {
  accountName?: string;
  currentBalance?: number;
  organizationCode?: string;
  pdtBankAccountDetails?: string;
}

interface TransactionFormData {
  amount: string;
  transactionType: string;
  transactionNumber: string;
  file: File | null;
}

interface TransactionHistoryItem {
  id: string | number;
  userId?: number;
  amount: number;
  transactionType: string;
  transactionNumber: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  fileUrl?: string | null;
  tenantId?: number;
}

export const fetchVirtualAccountDetails = async (tenantId: string): Promise<AccountDetails> => {
  const token = localStorage.getItem('accessToken') || '';
  
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/load-money/virtual-account/${tenantId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data?.message || 'Failed to fetch account details');
    }
    throw new Error('Failed to fetch account details');
  }
};

export const submitTransactionDetails = async (data: TransactionFormData): Promise<any> => {
  const formDataToSend = new FormData();
  formDataToSend.append('amount', data.amount);
  formDataToSend.append('transactionType', data.transactionType);
  formDataToSend.append('transactionNumber', data.transactionNumber);
  
  if (data.file) {
    formDataToSend.append('file', data.file);
  }

  const token = localStorage.getItem('accessToken') || '';
  
  try {
    const response = await axios.post(`${API_BASE_URL}/api/v1/load-money/submit`, formDataToSend, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      const errorMessage = error.response.data?.message || '';
      
      // Handle specific database constraint violations
      if (errorMessage.includes('duplicate key value violates unique constraint') && 
          errorMessage.includes('transaction_number')) {
        throw new Error(`Transaction number ${data.transactionNumber} has already been used. Please enter a unique transaction reference number.`);
      }
      
      // Handle other specific errors
      if (errorMessage.includes('constraint')) {
        throw new Error('Invalid data provided. Please check your inputs and try again.');
      }
      
      throw new Error(errorMessage || 'Failed to submit transaction details');
    }
    throw new Error('Failed to submit transaction details. Please check your connection and try again.');
  }
};

export const fetchTransactionHistory = async (
  tenantId: string,
  page: number = 0,
  size: number = 20
) => {
  const token = localStorage.getItem("accessToken") || '';
  
  try {
    const response = await axios.get(
      `${API_BASE_URL}/api/v1/load-money/history/${tenantId}`,
      {
        params: { page, size },
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw new Error(error.response.data?.message || 'Failed to fetch transaction history');
    }
    throw new Error('Failed to fetch transaction history');
  }
};

