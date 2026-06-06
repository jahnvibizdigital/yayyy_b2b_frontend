import React, { useEffect, useRef, useState } from 'react';
import { cartService } from '../services/cartService';

interface WishlistItem {
  wishlistId: number;
  voucher: {
    id: number;
    brand: string;
    categoryId: number;
    categoryName: string;
    type: string;
    description: string;
    imageUrl?: string;
    denominations: number[];
    status: string;
    deleted: boolean;
  };
}

interface CartRequest {
    voucherId: number;
    quantity: number;
    denomination?: number;
  }

interface WishlistIconProps {
  wishlistItems: WishlistItem[];
  onClick: () => void;
}

export const WishlistIcon: React.FC<WishlistIconProps> = ({ wishlistItems, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="relative p-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 dark:from-pink-600 dark:to-rose-700 dark:hover:from-pink-500 dark:hover:to-rose-600 text-white shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-pink-500/20 dark:focus:ring-pink-400/20"
    >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
      </svg>
      {wishlistItems.length > 0 && (
        <div className="absolute -top-2 -right-2 bg-gradient-to-r from-red-500 to-pink-600 dark:from-red-600 dark:to-pink-700 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center shadow-lg animate-pulse">
          {wishlistItems.length > 99 ? '99+' : wishlistItems.length}
        </div>
      )}
    </button>
  );
};

interface WishlistPopoverProps {
  wishlistItems: WishlistItem[];
  onClose: () => void;
  onRemoveFromWishlist: (voucherId: number) => void;
  onMoveToCart?: (item: WishlistItem) => void;
  onCartUpdate?: () => void;
  refreshCart?: () => Promise<void>;
}

export const WishlistPopover: React.FC<WishlistPopoverProps> = ({ 
  wishlistItems, 
  onClose, 
  onRemoveFromWishlist,
  onMoveToCart,
  onCartUpdate,
  refreshCart
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [loadingItems, setLoadingItems] = useState<Set<number>>(new Set());
  const [successItems, setSuccessItems] = useState<Set<number>>(new Set());
  const [deletingItems, setDeletingItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = 'none';
  };

  const handleAddToCart = async (item: WishlistItem) => {
    try {
      setLoadingItems(prev => new Set(prev).add(item.voucher.id));
      
      const cartRequest: CartRequest = {
        voucherId: item.voucher.id,
        quantity: 1,
        denomination: Math.min(...item.voucher.denominations)
      };
      
      await cartService.addToCart(cartRequest);
      
      // Show success feedback
      setSuccessItems(prev => new Set(prev).add(item.voucher.id));
      
      // Call the optional callback if provided
      if (onMoveToCart) {
        onMoveToCart(item);
      }

      // Automatically remove from wishlist after adding to cart
      await handleRemoveFromWishlist(item.voucher.id);

      // Force refresh cart state
      if (refreshCart) {
        await refreshCart();
      } else if (onCartUpdate) {
        onCartUpdate();
      }

      // Reload window to ensure cart is updated properly
      window.location.reload();

    } catch (error) {
      console.error('Failed to add item to cart:', error);
      // Clear success state on error
      setSuccessItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.voucher.id);
        return newSet;
      });
    } finally {
      setLoadingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.voucher.id);
        return newSet;
      });
    }
  };

  const handleRemoveFromWishlist = async (voucherId: number) => {
    try {
      setDeletingItems(prev => new Set(prev).add(voucherId));
      await onRemoveFromWishlist(voucherId);
    } catch (error) {
      console.error('Failed to remove item from wishlist:', error);
    } finally {
      setDeletingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(voucherId);
        return newSet;
      });
    }
  };

  return (
    <div className="absolute right-0 top-16 w-[500px] bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm rounded-3xl shadow-2xl border border-white/20 dark:border-gray-600/20 z-50 overflow-hidden animate-in slide-in-from-top-5 duration-200">
      <div ref={popoverRef}>
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-500 to-rose-600 dark:from-pink-600 dark:to-rose-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-white/20 dark:bg-white/30 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-white">My Wishlist</h3>
              <span className="bg-white/20 dark:bg-white/30 text-white text-sm px-3 py-1 rounded-full font-semibold">
                {wishlistItems.length}
              </span>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10 dark:hover:bg-white/20"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[500px] overflow-y-auto">
          {wishlistItems.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-pink-100 to-rose-100 dark:from-pink-900/20 dark:to-rose-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-pink-400 dark:text-pink-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Your wishlist is empty</h4>
              <p className="text-gray-600 dark:text-gray-300 text-sm">Add items to your wishlist to save them for later!</p>
            </div>
          ) : (
            <div className="p-6 space-y-4">
              {wishlistItems.map((item) => (
                <div key={item.wishlistId} className="bg-white dark:bg-gray-700 rounded-2xl p-5 shadow-lg hover:shadow-xl transition-all duration-200 border border-gray-100 dark:border-gray-600">
                  <div className="flex items-center space-x-5">
                    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-600 dark:to-gray-700">
                      {item.voucher.imageUrl ? (
                        <img
                          src={item.voucher.imageUrl}
                          alt={item.voucher.brand}
                          className="w-full h-full object-cover"
                          onError={handleImageError}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-500 to-rose-600 dark:from-pink-600 dark:to-rose-700">
                          <span className="text-white font-bold text-lg">
                            {item.voucher.brand.charAt(0)}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 dark:text-white truncate text-base">
                        {item.voucher.brand}
                      </h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{item.voucher.categoryName}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className="text-base font-bold text-gray-900 dark:text-white">
                          ₹{Math.min(...item.voucher.denominations)} - ₹{Math.max(...item.voucher.denominations)}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex flex-row space-x-3">
                      <button
                        onClick={() => handleAddToCart(item)}
                        disabled={loadingItems.has(item.voucher.id) || successItems.has(item.voucher.id)}
                        className={`${
                          successItems.has(item.voucher.id)
                            ? 'bg-green-500 cursor-default'
                            : loadingItems.has(item.voucher.id)
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 transform hover:scale-105'
                        } text-white p-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center min-w-[40px]`}
                        title={
                          successItems.has(item.voucher.id) 
                            ? "Added to Cart!" 
                            : loadingItems.has(item.voucher.id) 
                            ? "Adding to Cart..." 
                            : "Add to Cart"
                        }
                      >
                        {successItems.has(item.voucher.id) ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        ) : loadingItems.has(item.voucher.id) ? (
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13v6a2 2 0 002 2h6a2 2 0 002-2v-6" />
                          </svg>
                        )}
                      </button>
                      <button
                        onClick={() => handleRemoveFromWishlist(item.voucher.id)}
                        disabled={loadingItems.has(item.voucher.id) || successItems.has(item.voucher.id) || deletingItems.has(item.voucher.id)}
                        className={`${
                          deletingItems.has(item.voucher.id)
                            ? 'bg-gray-400 cursor-not-allowed'
                            : loadingItems.has(item.voucher.id) || successItems.has(item.voucher.id)
                            ? 'opacity-50 cursor-not-allowed'
                            : 'hover:from-red-600 hover:to-pink-700 transform hover:scale-105'
                        } bg-gradient-to-r from-red-500 to-pink-600 text-white p-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center min-w-[40px]`}
                        title={deletingItems.has(item.voucher.id) ? "Removing..." : "Remove from Wishlist"}
                      >
                        {deletingItems.has(item.voucher.id) ? (
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {wishlistItems.length > 0 && (
          <div className="border-t border-gray-200 p-4 bg-gray-50">
            <div className="flex items-center justify-center">
              <span className="text-sm text-gray-600">
                {wishlistItems.length} item{wishlistItems.length !== 1 ? 's' : ''} in wishlist
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
