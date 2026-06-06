import { API_BASE_URL } from "@/config/api";
import axios from 'axios';

interface AddToCartRequest {
  voucherId: number;
  quantity: number;
}

interface CartItem {
  id: number;
  voucherId: number;
  voucherName: string;
  voucherType: string;
  unitPrice: number;
  quantity: number;
  linePrice: number;
  pointsNeeded: number;
}

interface CartResponse {
  cartId: number;
  userId: number;
  cartExpired: boolean;
  items: CartItem[];
  cartTotal: number;
}

export const addToCart = async (item: AddToCartRequest): Promise<CartResponse> => {
  try {
    const response = await axios.post(`${API_BASE_URL}/api/v1/cart/items`, item);
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || `Failed to add item to cart: ${error.message}`);
  }
};

export const removeFromCart = async (itemId: number): Promise<CartResponse> => {
  try {
    const response = await axios.delete(`${API_BASE_URL}/api/v1/cart/items/${itemId}`);
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || `Failed to remove item from cart: ${error.message}`);
  }
};

export const getCart = async (): Promise<CartResponse> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/v1/cart`);
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || `Failed to get cart: ${error.message}`);
  }
};

export const updateCartItemQuantity = async (itemId: number, quantity: number): Promise<CartResponse> => {
  try {
    const response = await axios.put(`${API_BASE_URL}/api/v1/cart/items/${itemId}/quantity`, { quantity });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || `Failed to update item quantity: ${error.message}`);
  }
};

// Keep the object export for backward compatibility
export const cartService = {
  addToCart,
  removeFromCart,
  getCart,
  updateCartItemQuantity,
};

