import { API_BASE_URL } from "@/config/api";
import axios from 'axios';

interface WalletBalance {
  userId: number;
  balance: number;
  currency: string;
  lastUpdated: string;
}

export const walletService = {
  getWalletBalance: async (): Promise<WalletBalance> => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/user-wallets`);
      return response.data;
    } catch (error: any) {
      throw new Error(error.response?.data?.message || `Failed to get wallet balance: ${error.message}`);
    }
  },
};
