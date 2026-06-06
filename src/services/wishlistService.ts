import { API_BASE_URL } from '@/config/api';
import axios from 'axios';

export interface WishlistRequest {
  voucherIds: number[];
}

export interface WishlistResponse {
  message?: string;
  success?: boolean;
  data?: any;
}

class WishlistService {
  async addToWishlist(voucherIds: number[]): Promise<WishlistResponse> {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/wishlist`, { voucherIds });
      return response.data;
    } catch (error: any) {
      console.error('Error adding to wishlist:', error);
      throw new Error(error.response?.data?.message || 'Failed to add to wishlist');
    }
  }

  async removeFromWishlist(voucherId: number): Promise<WishlistResponse> {
    try {
      const response = await axios.delete(`${API_BASE_URL}/api/v1/wishlist/${voucherId}`);
      return response.data;
    } catch (error: any) {
      console.error('Error removing from wishlist:', error);
      throw new Error(error.response?.data?.message || 'Failed to remove from wishlist');
    }
  }

  async removeAllFromWishlist(): Promise<WishlistResponse> {
    try {
      const response = await axios.delete(`${API_BASE_URL}/api/v1/wishlist`);
      return response.data;
    } catch (error: any) {
      console.error('Error removing all from wishlist:', error);
      throw new Error(error.response?.data?.message || 'Failed to remove all from wishlist');
    }
  }

  async getWishlist(): Promise<any[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/wishlist`);
      return response.data.data || response.data;
    } catch (error: any) {
      console.error('Error getting wishlist:', error);
      throw new Error(error.response?.data?.message || 'Failed to get wishlist');
    }
  }

  async getWishlistItems(): Promise<any[]> {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/v1/wishlist/items`);
      return response.data.data || response.data;
    } catch (error: any) {
      console.error('Error getting wishlist items:', error);
      throw new Error(error.response?.data?.message || 'Failed to get wishlist items');
    }
  }
}

export const wishlistService = new WishlistService();
