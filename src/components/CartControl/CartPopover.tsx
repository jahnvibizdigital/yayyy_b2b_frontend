import React from 'react';
import { useRouter } from 'next/navigation';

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

interface CartPopoverProps {
  cartItems: CartItem[];
  onClose: () => void;
  onRemoveFromCart: (itemId: number) => void;
  totalValue: number;
}

const CartPopover: React.FC<CartPopoverProps> = ({ 
  cartItems, 
  onClose, 
  onRemoveFromCart, 
  totalValue 
}) => {
  const router = useRouter();
  
  // Calculate total points needed
  const totalPointsNeeded = cartItems.reduce((sum, item) => sum + item.pointsNeeded, 0);
  
  const handleCheckout = () => {
    router.push('/checkout');
    onClose(); // Close the popover when navigating
  };

  return (
    <div className="absolute top-full right-0 mt-2 w-[520px] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 z-50">
      <div className="p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white">Shopping Cart</h3>
          <button
            onClick={onClose}
            className="text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:hover:text-white p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {cartItems.length === 0 ? (
          <div className="text-center py-16">
            <svg className="w-20 h-20 text-gray-300 dark:text-gray-600 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-1.8 5.2M7 13l-2.35-2.65M15 17a2 2 0 104 0 2 2 0 00-4 0zM9 17a2 2 0 104 0 2 2 0 00-4 0z" />
            </svg>
            <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">Your cart is empty</p>
            <p className="text-gray-400 dark:text-gray-500 text-base mt-2">Add vouchers to get started</p>
          </div>
        ) : (
          <>
            <div className="max-h-80 overflow-y-auto mb-8 space-y-4">
              {cartItems.map((item) => (
                <div key={item.id} className="relative bg-gradient-to-r from-white to-gray-50 dark:from-gray-700 dark:to-gray-600 rounded-xl border border-gray-200 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-lg transition-all duration-300 overflow-hidden">
                  <div className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 rounded-lg flex items-center justify-center mr-4 shadow-md text-left">
                          <span className="text-white font-bold text-base">{item.voucherName.charAt(0)}</span>
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-base text-gray-900 dark:text-white mb-1 text-left">{item.voucherName}</p>
                          <span className="flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 w-fit">
                            {item.voucherType}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => onRemoveFromCart(item.id)}
                        className="text-gray-400 dark:text-gray-300 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 p-2 rounded-lg transition-colors flex-shrink-0"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1-1H8a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                    
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600 dark:text-gray-300">Unit Price:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">₹{item.unitPrice.toLocaleString()}</span>
                        <span className="text-gray-400 dark:text-gray-500">×</span>
                        <div className="bg-white dark:bg-gray-700 rounded px-2 py-1 border dark:border-gray-600">
                          <span className="text-sm font-medium text-gray-900 dark:text-white">{item.quantity}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Points: {item.pointsNeeded}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total</p>
                        <p className="text-lg font-bold text-green-600 dark:text-green-400">₹{item.linePrice.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Decorative accent */}
                  <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700"></div>
                </div>
              ))}
            </div>
            
            <div className="border-t border-gray-200 dark:border-gray-600 pt-8">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-6 mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xl font-semibold text-gray-900 dark:text-white">Total Amount:</span>
                  <span className="text-3xl font-bold text-green-600 dark:text-green-400">₹{totalValue.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-medium text-gray-700 dark:text-gray-300">Total Points Needed:</span>
                  <span className="text-xl font-bold text-blue-600 dark:text-blue-400">{totalPointsNeeded.toLocaleString()}</span>
                </div>
              </div>
              <button 
                onClick={handleCheckout}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 dark:from-green-700 dark:to-green-800 text-white py-4 px-6 rounded-xl font-semibold hover:from-green-700 hover:to-green-800 dark:hover:from-green-600 dark:hover:to-green-700 transition-all duration-300 text-lg shadow-lg hover:shadow-xl"
              >
                Proceed to Checkout
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CartPopover;
