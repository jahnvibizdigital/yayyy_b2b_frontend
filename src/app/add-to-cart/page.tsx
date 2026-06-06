"use client";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { voucherService } from "@/services/voucherService";
import { cartService } from "@/services/cartService";
import LoadingOverlay from "@/components/LoadingOverlay";
import { CartIcon, CartPopover } from "@/components/CartControl";
import { WishlistIcon, WishlistPopover } from "@/components/WishlistControl";
import { wishlistService } from "@/services/wishlistService";

interface Voucher {
  id: number;
  brand: string;
  categoryId: number;
  categoryName: string;
  type: string;
  voucherLink: string;
  value: number;
  description: string;
  createdBy: number;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string | null;
  status: string;
  termsAndConditions: string | null;
  stepsToRedeem: string | null;
  deleted: boolean;
  isEnabledForUser: boolean;
  denominations: number[];
}

interface CartItem {
  id: number;
  voucherId: number;
  voucherName: string;
  voucherType: string;
  unitPrice: number;
  quantity: number;
  linePrice: number;
  denomination?: number;
  pointsNeeded: number;
}

interface CartData {
  cartId: number;
  userId: number;
  cartExpired: boolean;
  items: CartItem[];
  cartTotal: number;
  conversionRate?: number;
}

interface CartRequest {
  voucherId: number;
  quantity: number;
  denomination?: number;
}

function AddToCartContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const voucherId = searchParams?.get('voucherId');

  const [voucher, setVoucher] = useState<Voucher | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cartData, setCartData] = useState<CartData | null>(null);
  const [wishlistData, setWishlistData] = useState<any[]>([]);
  const [showCartPopover, setShowCartPopover] = useState(false);
  const [showWishlistPopover, setShowWishlistPopover] = useState(false);
  const [addingToCart, setAddingToCart] = useState(false);
  const [updatingQuantity, setUpdatingQuantity] = useState<number | null>(null);
  const [removingFromCart, setRemovingFromCart] = useState<number | null>(null);
  const [selectedDenomination, setSelectedDenomination] = useState<number | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'description' | 'terms' | 'redeem'>('description');
  const [buyingNow, setBuyingNow] = useState(false);
  const [addingToWishlist, setAddingToWishlist] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (!voucherId) {
      router.push('/viewVouchers');
      return;
    }
    fetchVoucher();
    loadCart();
    loadWishlist();
  }, [voucherId, router]);

  const fetchVoucher = async () => {
    try {
      setLoading(true);
      setError(null);
      const vouchers = await voucherService.getVouchers();
      const foundVoucher: Voucher | undefined = vouchers.find((v: Voucher) => v.id === parseInt(voucherId!));
      
      if (!foundVoucher) {
        throw new Error('Voucher not found');
      }
      
      setVoucher(foundVoucher);
      
      if (foundVoucher.denominations && foundVoucher.denominations.length > 0) {
        setSelectedDenomination(foundVoucher.denominations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch voucher');
      console.error('Error fetching voucher:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCart = async () => {
    try {
      const response = await cartService.getCart();
      setCartData(response);
    } catch (err) {
      console.error('Error loading cart:', err);
    }
  };

  const loadWishlist = async () => {
    try {
      const response = await wishlistService.getWishlistItems();
      setWishlistData(response);
    } catch (err) {
      console.error('Error loading wishlist:', err);
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000); // Auto-hide after 5 seconds
  };

  const addToCart = async () => {
    if (!voucher) return;

    // Check if this specific voucher + denomination combination is already in cart
    const isAlreadyInCart = cartData?.items.some(item => 
      item.voucherId === voucher.id && 
      item.denomination === selectedDenomination
    );
    
    if (isAlreadyInCart) {
      setError('This denomination is already in your cart. Check your cart items below to adjust quantity.');
      return;
    }

    if (voucher.denominations && voucher.denominations.length > 0 && !selectedDenomination) {
      setError('Please select a denomination before adding to cart');
      return;
    }

    try {
      setAddingToCart(true);
      setError(null);

      const cartRequest: CartRequest = {
        voucherId: voucher.id,
        quantity: quantity,
        ...(selectedDenomination && { denomination: selectedDenomination })
      };

      const response = await cartService.addToCart(cartRequest);
      setCartData(response);
      
      // Reset selection after adding to cart
      setSelectedDenomination(null);
      setQuantity(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add item to cart');
      console.error('Error adding to cart:', err);
    } finally {
      setAddingToCart(false);
    }
  };

  const addToWishlist = async () => {
    if (!voucher) return;

    try {
      setAddingToWishlist(true);
      setError(null);

      const responseData = await wishlistService.addToWishlist([voucher.id]);
      console.log('Wishlist API Response:', responseData);
      
      // Reload wishlist after adding
      await loadWishlist();
      
      // Show success toast with API response
      showToast(
        responseData.message || `${voucher.brand} has been added to your wishlist successfully!`,
        'success'
      );
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add to wishlist';
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error('Error adding to wishlist:', err);
    } finally {
      setAddingToWishlist(false);
    }
  };

  const removeFromWishlist = async (voucherId: number) => {
    try {
      setError(null);
      await wishlistService.removeFromWishlist(voucherId);
      await loadWishlist(); // Reload wishlist after removal
      showToast('Item removed from wishlist successfully!', 'success');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove from wishlist';
      setError(errorMessage);
      showToast(errorMessage, 'error');
      console.error('Error removing from wishlist:', err);
    }
  };

  const buyNow = async () => {
    if (!voucher) return;

    if (voucher.denominations && voucher.denominations.length > 0 && !selectedDenomination) {
      setError('Please select a denomination before proceeding');
      return;
    }

    try {
      setBuyingNow(true);
      setError(null);

      // Check if this specific voucher + denomination combination is already in cart
      const existingItem = cartData?.items.find(item => 
        item.voucherId === voucher.id && 
        item.denomination === selectedDenomination
      );

      if (existingItem) {
        // If already in cart, just redirect to checkout
        router.push('/checkout');
      } else {
        // Add to cart first, then redirect to checkout
        const cartRequest: CartRequest = {
          voucherId: voucher.id,
          quantity: quantity,
          ...(selectedDenomination && { denomination: selectedDenomination })
        };

        const response = await cartService.addToCart(cartRequest);
        setCartData(response);
        router.push('/checkout');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to proceed to checkout');
      console.error('Error during buy now:', err);
    } finally {
      setBuyingNow(false);
    }
  };

  const removeFromCart = async (itemId: number) => {
    try {
      setRemovingFromCart(itemId);
      setError(null);
      const response = await cartService.removeFromCart(itemId);
      setCartData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove item from cart');
      console.error('Error removing from cart:', err);
    } finally {
      setRemovingFromCart(null);
    }
  };

  const updateCartItemQuantity = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    
    try {
      setUpdatingQuantity(itemId);
      setError(null);

      const response = await cartService.updateCartItemQuantity(itemId, newQuantity);
      setCartData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update quantity');
      console.error('Error updating quantity:', err);
    } finally {
      setUpdatingQuantity(null);
    }
  };

  const getVoucherCartItem = () => {
    if (!voucher || !selectedDenomination) return null;
    return cartData?.items.find(item => 
      item.voucherId === voucher.id && 
      item.denomination === selectedDenomination
    );
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = 'none';
  };

  const formatType = (type: string) => {
    return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatTextContent = (text: string) => {
    let sections = text.split('\n\n').filter(section => section.trim());
    
    if (sections.length === 1) {
      const lines = text.split('\n').filter(line => line.trim());
      sections = [];
      let currentSection: string[] = [];
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (/^\d+$/.test(line) && currentSection.length > 0) {
          sections.push(currentSection.join('\n'));
          currentSection = [line];
        } else {
          currentSection.push(line);
        }
      }
      
      if (currentSection.length > 0) {
        sections.push(currentSection.join('\n'));
      }
    }
    
    return sections.map((section, sectionIndex) => {
      const lines = section.split('\n').filter(line => line.trim());
      
      if (lines.length === 0) return null;
      
      const firstLine = lines[0].trim();
      
      const isNumberedHeading = /^\d+$/.test(firstLine);
      const isHeading = isNumberedHeading || 
                       firstLine.endsWith(':') || 
                       firstLine === firstLine.toUpperCase() || 
                       (firstLine.length < 50 && lines.length > 1 && !firstLine.includes('.'));
      
      if (isHeading && lines.length > 1) {
        let heading = firstLine;
        let contentLines = lines.slice(1);
        
        if (isNumberedHeading && lines.length > 1) {
          const possibleTitle = lines[1].trim();
          if (possibleTitle && possibleTitle.length < 100) {
            heading = `${firstLine}. ${possibleTitle}`;
            contentLines = lines.slice(2);
          }
        } else {
          heading = heading.replace(':', '');
        }
        
        return (
          <div key={sectionIndex} className="mb-8">
            <h4 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center mr-3 flex-shrink-0">
                <span className="text-white font-bold text-sm">
                  {isNumberedHeading ? firstLine : '•'}
                </span>
              </div>
              {isNumberedHeading ? lines[1]?.trim() || heading : heading}
            </h4>
            {contentLines.length > 0 && (
              <div className="ml-11">
                <ul className="space-y-3 text-gray-700 dark:text-gray-300">
                  {contentLines.map((item, itemIndex) => (
                    <li key={itemIndex} className="flex items-start">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mt-2.5 mr-4 flex-shrink-0"></div>
                      <span className="leading-relaxed text-base">{item.replace(/^[-•*]\s*/, '').trim()}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      } else {
        if (lines.length === 1) {
          return (
            <div key={sectionIndex} className="mb-6">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-base bg-gray-50 dark:bg-gray-700 p-4 rounded-xl border-l-4 border-blue-400">
                {firstLine}
              </p>
            </div>
          );
        } else {
          return (
            <div key={sectionIndex} className="mb-8">
              <ul className="space-y-3 text-gray-700 dark:text-gray-300">
                {lines.map((item, itemIndex) => (
                  <li key={itemIndex} className="flex items-start">
                    <div className="w-2 h-2 bg-blue-400 rounded-full mt-2.5 mr-4 flex-shrink-0"></div>
                    <span className="leading-relaxed text-base">{item.replace(/^[-•*]\s*/, '').trim()}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        }
      }
    });
  };

  if (loading) {
    return <LoadingOverlay message="Loading Voucher..." />;
  }

  if (error && !voucher) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-red-50 dark:from-red-900/20 dark:to-red-900/20 dark:bg-gray-900">
        <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-3xl shadow-2xl max-w-md mx-4 border border-gray-200 dark:border-gray-700">
          <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-red-500 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Oops! Something went wrong</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">{error}</p>
          <button
            onClick={() => router.push('/viewVouchers')}
            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-8 py-3 rounded-full hover:from-blue-600 hover:to-blue-700 transition-all duration-200 transform hover:scale-105 font-semibold shadow-lg"
          >
            Back to Vouchers
          </button>
        </div>
      </div>
    );
  }

  const cartItem = getVoucherCartItem();
  const isInCart = !!cartItem;

  return (
    <>
      <Breadcrumb pageName="Add To Cart" />
      
      {toast && (
        <div className={`fixed top-4 right-4 z-[10000] p-4 rounded-2xl shadow-2xl backdrop-blur-sm border-2 transform transition-all duration-500 animate-in slide-in-from-right ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 border-green-200 dark:border-green-700 text-green-800 dark:text-green-300' 
            : 'bg-gradient-to-r from-red-50 to-red-50 dark:from-red-900/30 dark:to-red-900/30 border-red-200 dark:border-red-700 text-red-800 dark:text-red-300'
        }`}>
          <div className="flex items-center space-x-3 max-w-sm">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
            }`}>
              {toast.type === 'success' ? (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm leading-tight">{toast.message}</p>
            </div>
            <button
              onClick={() => setToast(null)}
              className={`ml-2 rounded-full p-1 transition-colors ${
                toast.type === 'success' 
                  ? 'hover:bg-green-200 dark:hover:bg-green-800/50 text-green-600 dark:text-green-400' 
                  : 'hover:bg-red-200 dark:hover:bg-red-800/50 text-red-600 dark:text-red-400'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
      
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-blue-100 dark:from-gray-900 dark:via-gray-800 dark:to-blue-900/20">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-12">
            <button
              onClick={() => router.back()}
              className="group flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white transition-all duration-200 bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 border border-gray-200 dark:border-gray-700"
            >
              <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mr-3 group-hover:bg-gray-200 dark:group-hover:bg-gray-600 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </div>
              <span className="font-semibold">Back to Vouchers</span>
            </button>
            
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-full p-2 shadow-lg border border-gray-200 dark:border-gray-700">
                  <WishlistIcon 
                    wishlistItems={wishlistData || []}
                    onClick={() => setShowWishlistPopover(!showWishlistPopover)}
                  />
                </div>
                
                {showWishlistPopover && (
                  <WishlistPopover
                    wishlistItems={wishlistData || []}
                    onClose={() => setShowWishlistPopover(false)}
                    onRemoveFromWishlist={removeFromWishlist}
                  />
                )}
              </div>
              
              <div className="relative">
                <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm rounded-full p-2 shadow-lg border border-gray-200 dark:border-gray-700">
                  <CartIcon 
                    cartItemsCount={cartData?.items.length || 0}
                    onClick={() => setShowCartPopover(!showCartPopover)}
                  />
                </div>
                
                {showCartPopover && (
                  <CartPopover
                    cartItems={cartData?.items || []}
                    onClose={() => setShowCartPopover(false)}
                    onRemoveFromCart={removeFromCart}
                    totalValue={cartData?.cartTotal || 0}
                  />
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-gradient-to-r from-red-50 to-red-50 dark:from-red-900/20 dark:to-red-900/20 border border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 px-6 py-4 rounded-2xl mb-8 shadow-lg animate-pulse">
              <div className="flex items-center">
                <svg className="w-5 h-5 mr-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            </div>
          )}

          {voucher && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 max-w-7xl mx-auto mb-8">
                <div className="lg:col-span-2">
                  <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden sticky top-8 border border-white/20 dark:border-gray-700/30">
                    <div className="relative h-96 overflow-hidden group">
                      {voucher.imageUrl ? (
                        <img
                          src={voucher.imageUrl}
                          alt={voucher.brand}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          onError={handleImageError}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 via-red-500 to-red-500 relative overflow-hidden">
                          <div className="absolute inset-0 bg-black/10"></div>
                          <div className="text-center relative z-10">
                            <div className="w-24 h-24 bg-white/20 backdrop-blur-sm rounded-3xl flex items-center justify-center mb-4 mx-auto shadow-2xl">
                              <div className="text-4xl font-bold text-white">
                                {voucher.brand.charAt(0)}
                              </div>
                            </div>
                            <div className="text-white text-xl font-bold tracking-wide drop-shadow-lg">
                              {voucher.brand}
                            </div>
                          </div>
                          <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse"></div>
                          <div className="absolute bottom-10 right-10 w-16 h-16 bg-white/10 rounded-full animate-bounce delay-300"></div>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </div>
                    <div className="p-8">
                      <div className="flex items-start justify-between mb-6">
                        <div>
                          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">{voucher.brand}</h1>
                          <p className="text-gray-600 dark:text-gray-300 mb-4 font-medium text-lg">{voucher.categoryName}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                          <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          {formatType(voucher.type)}
                        </span>
                        {isInCart && (
                          <div className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-3 py-1 rounded-full text-sm font-bold animate-pulse">
                            ✓ In Cart
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-3 space-y-8">
                  {voucher.denominations && voucher.denominations.length > 0 && (
                    <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 border border-white/20 dark:border-gray-700/30 hover:shadow-2xl transition-all duration-300">
                      <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center">
                          <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center mr-4 shadow-lg">
                            <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a1.994 1.994 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                          </div>
                          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Choose Your Amount</h2>
                        </div>
                        {selectedDenomination && (
                          <div className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/30 dark:to-green-900/30 border-2 border-emerald-200 dark:border-emerald-700 px-6 py-3 rounded-2xl">
                            <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                              ₹{selectedDenomination.toLocaleString('en-IN')}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                        {voucher.denominations.map((denomination, index) => {
                          const isSelected = selectedDenomination === denomination;
                          const isInCartForThisDenomination = cartData?.items.some(item => 
                            item.voucherId === voucher.id && 
                            item.denomination === denomination
                          );
                          
                          return (
                            <button
                              key={index}
                              type="button"
                              onClick={() => {
                                setSelectedDenomination(denomination);
                                setQuantity(1);
                              }}
                              className={`relative group p-6 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 ${
                                isSelected
                                  ? 'border-emerald-500 bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-900/30 dark:to-green-900/30 shadow-xl scale-105'
                                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-emerald-300 dark:hover:border-emerald-600 hover:bg-gradient-to-br hover:from-emerald-50/50 hover:to-green-50/50 dark:hover:from-emerald-900/20 dark:hover:to-green-900/20 shadow-lg hover:shadow-xl'
                              }`}
                            >
                              <div className="text-center">
                                <div className={`text-xl font-bold transition-colors ${
                                  isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-800 dark:text-gray-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                                }`}>
                                  ₹{denomination.toLocaleString('en-IN')}
                                </div>
                                {isInCartForThisDenomination && (
                                  <div className="text-xs text-green-600 dark:text-green-400 font-medium mt-1">
                                    In Cart
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!isInCart && (
                    <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 border border-white/20 dark:border-gray-700/30 hover:shadow-2xl transition-all duration-300">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-red-600 rounded-xl flex items-center justify-center mr-4">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a1.994 1.994 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                          </div>
                          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Quantity</h2>
                        </div>
                        <div className="flex items-center space-x-4 bg-gray-50 dark:bg-gray-700 rounded-2xl p-2">
                          <button
                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                            disabled={quantity <= 1}
                            className="w-12 h-12 rounded-xl bg-white dark:bg-gray-600 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 hover:scale-110 disabled:hover:scale-100 border border-gray-200 dark:border-gray-500"
                          >
                            <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                            </svg>
                          </button>
                          <div className="w-20 h-12 bg-white dark:bg-gray-600 rounded-xl shadow-lg flex items-center justify-center border border-gray-200 dark:border-gray-500">
                            <span className="font-bold text-xl text-gray-800 dark:text-gray-200">{quantity}</span>
                          </div>
                          <button
                            onClick={() => setQuantity(quantity + 1)}
                            className="w-12 h-12 rounded-xl bg-white dark:bg-gray-600 shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-110 border border-gray-200 dark:border-gray-500"
                          >
                            <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-3xl shadow-xl p-8 border border-white/20 dark:border-gray-700/30 hover:shadow-2xl transition-all duration-300">
                    <div className="flex items-center mb-6">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mr-4">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5-5M17 21a2 2 0 100-4 2 2 0 000 4zM9 21a2 2 0 100-4 2 2 0 000 4z" />
                        </svg>
                      </div>
                      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Shopping Cart</h2>
                    </div>
                    
                    {cartData && cartData.conversionRate && (
                      <div className="mb-6 bg-gradient-to-r from-amber-50 to-yellow-50 dark:from-amber-900/20 dark:to-yellow-900/20 rounded-2xl p-4 border border-amber-200 dark:border-amber-700">
                        <div className="flex items-center justify-center">
                          <div className="text-center">
                            <span className="text-amber-700 dark:text-amber-300 font-semibold">
                              Conversion Rate: 1 Point = ₹{cartData.conversionRate}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {isInCart && cartItem ? (
                      <div className="space-y-6">
                        <div className="bg-gradient-to-r from-blue-50 to-blue-50 dark:from-blue-900/20 dark:to-blue-900/20 rounded-2xl p-6 border border-blue-100 dark:border-blue-700">
                          <div className="flex items-center justify-between mb-4">
                            <span className="font-semibold text-gray-700 dark:text-gray-300 text-lg">Quantity:</span>
                            <div className="flex items-center space-x-4">
                              <button
                                onClick={() => updateCartItemQuantity(cartItem.id, cartItem.quantity - 1)}
                                disabled={cartItem.quantity <= 1 || updatingQuantity === cartItem.id}
                                className="w-12 h-12 rounded-full bg-white dark:bg-gray-700 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 hover:scale-110 disabled:hover:scale-100 border border-gray-200 dark:border-gray-600"
                              >
                                <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                                </svg>
                              </button>
                              <div className="w-20 h-12 bg-white dark:bg-gray-700 rounded-full shadow-lg flex items-center justify-center border border-gray-200 dark:border-gray-600">
                                <span className="font-bold text-xl text-gray-800 dark:text-gray-200">
                                  {updatingQuantity === cartItem.id ? (
                                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                  ) : (
                                    cartItem.quantity
                                  )}
                                </span>
                              </div>
                              <button
                                onClick={() => updateCartItemQuantity(cartItem.id, cartItem.quantity + 1)}
                                disabled={updatingQuantity === cartItem.id}
                                className="w-12 h-12 rounded-full bg-white dark:bg-gray-700 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 hover:scale-110 disabled:hover:scale-100 border border-gray-200 dark:border-gray-600"
                              >
                                <svg className="w-5 h-5 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                              </button>
                              <button
                                onClick={() => removeFromCart(cartItem.id)}
                                disabled={removingFromCart === cartItem.id}
                                className="ml-2 bg-gradient-to-r from-red-500 to-red-600 text-white px-4 py-3 rounded-2xl hover:from-red-600 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 disabled:hover:scale-100 flex items-center justify-center space-x-2"
                              >
                                {removingFromCart === cartItem.id ? (
                                  <>
                                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                  </>
                                ) : (
                                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                )}
                              </button>
                            </div>
                          </div>
                          
                          {cartItem.pointsNeeded && (
                            <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-red-50 dark:from-blue-900/20 dark:to-red-900/20 rounded-xl border border-blue-200 dark:border-blue-700">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center mr-3">
                                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                    </svg>
                                  </div>
                                  <span className="font-medium text-blue-700 dark:text-blue-300">Points required for this denomination:</span>
                                </div>
                                <span className="text-xl font-bold text-blue-800 dark:text-blue-200">
                                  {cartItem.pointsNeeded.toLocaleString('en-IN')} pts
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <button
                            onClick={addToCart}
                            disabled={addingToCart || buyingNow || addingToWishlist || (voucher.denominations && voucher.denominations.length > 0 && !selectedDenomination)}
                            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold py-4 px-6 rounded-xl hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 shadow-lg flex items-center justify-center space-x-2 text-base relative overflow-hidden group"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent transform -skew-x-12 translate-x-full group-hover:translate-x-0 transition-transform duration-700"></div>
                            {addingToCart ? (
                              <>
                                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Adding...</span>
                              </>
                            ) : (
                              <>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5-5M17 21a2 2 0 100-4 2 2 0 000 4zM9 21a2 2 0 100-4 2 2 0 000 4z" />
                                </svg>
                                <span>Add to Cart</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={addToWishlist}
                            disabled={addingToWishlist || addingToCart || buyingNow}
                            className="bg-gradient-to-r from-red-500 to-rose-600 text-white font-semibold py-4 px-6 rounded-xl hover:from-red-600 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 shadow-lg flex items-center justify-center space-x-2 text-base relative overflow-hidden group"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent transform -skew-x-12 translate-x-full group-hover:translate-x-0 transition-transform duration-700"></div>
                            {addingToWishlist ? (
                              <>
                                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Adding...</span>
                              </>
                            ) : (
                              <>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                                </svg>
                                <span>Add to Wishlist</span>
                              </>
                            )}
                          </button>

                          <button
                            onClick={buyNow}
                            disabled={buyingNow || addingToCart || addingToWishlist || (voucher.denominations && voucher.denominations.length > 0 && !selectedDenomination)}
                            className="bg-gradient-to-r from-green-500 via-emerald-500 to-teal-600 text-white font-bold py-4 px-6 rounded-xl hover:from-green-600 hover:via-emerald-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 shadow-lg flex items-center justify-center space-x-2 text-base relative overflow-hidden group"
                          >
                            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent transform -skew-x-12 translate-x-full group-hover:translate-x-0 transition-transform duration-700"></div>
                            {buyingNow ? (
                              <>
                                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                <span>Processing...</span>
                              </>
                            ) : (
                              <>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                                </svg>
                                <span>Buy Now</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="text-center">
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Add to cart to continue shopping, add to wishlist to save for later, or buy now to proceed directly to checkout
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {(voucher.description || voucher.termsAndConditions || voucher.stepsToRedeem) && (
                <div className="max-w-7xl mx-auto">
                  <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-3xl shadow-xl overflow-hidden border border-white/20 dark:border-gray-700/30 hover:shadow-2xl transition-all duration-300">
                    <div className="flex bg-gradient-to-r from-gray-50 to-blue-50 dark:from-gray-700 dark:to-blue-900/30 border-b border-gray-200 dark:border-gray-700">
                      {voucher.description && (
                        <button
                          onClick={() => setActiveTab('description')}
                          className={`flex-1 px-8 py-6 text-lg font-semibold transition-all duration-300 relative overflow-hidden group ${
                            activeTab === 'description'
                              ? 'text-blue-700 bg-white dark:bg-gray-800 shadow-lg -mb-px border-b-2 border-blue-500'
                              : 'text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-white hover:bg-white/50'
                          }`}
                        >
                          <div className="flex items-center justify-center space-x-3 relative z-10">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                              activeTab === 'description' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-700 group-hover:bg-blue-50 dark:group-hover:bg-blue-800/30'
                            }`}>
                              <svg className={`w-5 h-5 ${activeTab === 'description' ? 'text-blue-600 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <span>Description</span>
                          </div>
                        </button>
                      )}
                      
                      {voucher.termsAndConditions && (
                        <button
                          onClick={() => setActiveTab('terms')}
                          className={`flex-1 px-8 py-6 text-lg font-semibold transition-all duration-300 relative overflow-hidden group ${
                            activeTab === 'terms'
                              ? 'text-blue-700 bg-white dark:bg-gray-800 shadow-lg -mb-px border-b-2 border-blue-500'
                              : 'text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-white hover:bg-white/50'
                          }`}
                        >
                          <div className="flex items-center justify-center space-x-3 relative z-10">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                              activeTab === 'terms' ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-700 group-hover:bg-blue-50 dark:group-hover:bg-blue-800/30'
                            }`}>
                              <svg className={`w-5 h-5 ${activeTab === 'terms' ? 'text-blue-600 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            </div>
                            <span>Terms & Conditions</span>
                          </div>
                        </button>
                      )}
                      
                      {voucher.stepsToRedeem && (
                        <button
                          onClick={() => setActiveTab('redeem')}
                          className={`flex-1 px-8 py-6 text-lg font-semibold transition-all duration-300 relative overflow-hidden group ${
                            activeTab === 'redeem'
                              ? 'text-green-700 bg-white dark:bg-gray-800 shadow-lg -mb-px border-b-2 border-green-500'
                              : 'text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-white hover:bg-white/50'
                          }`}
                        >
                          <div className="flex items-center justify-center space-x-3 relative z-10">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                              activeTab === 'redeem' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-gray-100 dark:bg-gray-700 group-hover:bg-green-50 dark:group-hover:bg-green-800/30'
                            }`}>
                              <svg className={`w-5 h-5 ${activeTab === 'redeem' ? 'text-green-600 dark:text-green-300' : 'text-gray-600 dark:text-gray-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                              </svg>
                            </div>
                            <span>How to Redeem</span>
                          </div>
                        </button>
                      )}
                    </div>

                    <div className="p-8 lg:p-12">
                      {activeTab === 'description' && voucher.description && (
                        <div className="space-y-6 animate-fadeIn">
                          <div className="flex items-center justify-center mb-8">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-3xl flex items-center justify-center mr-6 shadow-xl">
                              <svg className="w-9 h-9 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </div>
                            <h3 className="text-2xl text-gray-900 dark:text-white">About This Voucher</h3>
                          </div>
                          
                          <div className="bg-gradient-to-br from-blue-50 via-blue-50 to-blue-50 dark:from-blue-900/20 dark:via-blue-900/20 dark:to-blue-900/20 rounded-3xl p-8 lg:p-12 border-2 border-blue-200 dark:border-blue-700 shadow-inner">
                            <div className="prose prose-lg max-w-none text-gray-800 dark:text-gray-200">
                              <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-xl">
                                {voucher.description}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeTab === 'terms' && voucher.termsAndConditions && (
                        <div className="space-y-6 animate-fadeIn">
                          <div className="flex items-center justify-center mb-8">
                            <div className="w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-3xl flex items-center justify-center mr-6 shadow-xl">
                              <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <h3 className="text-2xl text-gray-900 dark:text-white">Terms & Conditions</h3>
                          </div>
                          
                          <div className="bg-gradient-to-br from-yellow-50 via-orange-50 to-red-50 dark:from-yellow-900/20 dark:via-orange-900/20 dark:to-red-900/20 rounded-3xl p-8 lg:p-12 border-2 border-yellow-200 dark:border-yellow-700 shadow-inner">
                            <div className="max-w-none text-gray-800 dark:text-gray-200">
                              <div className="w-full">
                                {formatTextContent(voucher.termsAndConditions)}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeTab === 'redeem' && voucher.stepsToRedeem && (
                        <div className="space-y-6 animate-fadeIn">
                          <div className="flex items-center justify-center mb-8">
                            <div className="w-8 h-8 bg-gradient-to-r from-green-400 to-emerald-500 rounded-3xl flex items-center justify-center mr-6 shadow-xl">
                              <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                            <h3 className="text-2xl text-gray-900 dark:text-white">How to Redeem</h3>
                          </div>
                          
                          <div className="bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-green-900/20 dark:via-emerald-900/20 dark:to-teal-900/20 rounded-3xl p-8 lg:p-12 border-2 border-green-200 dark:border-green-700 shadow-inner">
                            <div className="max-w-none text-gray-800 dark:text-gray-200">
                              <div className="w-full">
                                {formatTextContent(voucher.stepsToRedeem)}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default function AddToCart() {
  return (
    <Suspense fallback={<LoadingOverlay message="Loading..." />}>
      <AddToCartContent />
    </Suspense>
  );
}