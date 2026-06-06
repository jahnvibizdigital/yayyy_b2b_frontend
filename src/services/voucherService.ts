import { API_BASE_URL } from "@/config/api";
import axios from 'axios';

export const voucherService = {
  async getVouchers() {
    try {
      const tenantId = localStorage.getItem('tenantId');
      const response = await axios.get(`${API_BASE_URL}/api/v1/vouchers?tenantId=${tenantId}`);
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Failed to fetch vouchers';
      throw new Error(errorMessage);
    }
  },

  async toggleVoucherStatus(voucherId: number, tenantId: number, isEnabled: boolean) {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/v1/vouchers/${voucherId}/tenants/${tenantId}/enable`,
        { isEnabledForUser: isEnabled }
      );
      return response.data;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || `Failed to ${isEnabled ? 'enable' : 'disable'} voucher`;
      throw new Error(errorMessage);
    }
  }
};
