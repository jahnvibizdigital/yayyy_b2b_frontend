"use client";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import React, { useEffect, useState } from "react";
import { getCart } from "@/services/cartService";
import LoadingOverlay from "@/components/LoadingOverlay";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface CartItem {
  id: number;
  voucherId: number;
  voucherName: string;
  voucherType: string;
  unitPrice: number;
  quantity: number;
  linePrice: number;
}

interface CartData {
  cartId: number;
  userId: number;
  cartExpired: boolean;
  items: CartItem[];
  cartTotal: number;
}

export default function CheckoutPage() {
  const [cartData, setCartData] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const loadCart = async () => {
      try {
        const response = await getCart();
        setCartData(response);
      } catch (err) {
        console.error("Error loading cart:", err);
      } finally {
        setLoading(false);
      }
    };

    loadCart();
  }, []);

  const cartItems = cartData?.items || [];
  const subtotal = cartData?.cartTotal || 0;
  const total = subtotal;

  const handlePay = () => {
    const paymentData = {
      totalAmount: total,
      items: cartItems, // optional
    };

    localStorage.setItem("paymentData", JSON.stringify(paymentData));
    router.push("/payment");
  };

  return (
    <>
      <Breadcrumb pageName="Checkout" />

      <div className="mx-auto max-w-7xl px-4 py-8 dark:bg-gray-900">
        <div className="flex flex-col gap-8 lg:flex-row">
          {/* Cart Items - 70% */}
          <div className="lg:w-[70%]">
            <div className="mb-4">
              <button
                onClick={() => router.back()}
                className="group flex transform items-center rounded-full border border-gray-200 bg-white/70 px-4 py-2 text-gray-600 shadow-lg backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:text-gray-900 hover:shadow-xl dark:border-gray-700 dark:bg-gray-800/70 dark:text-gray-300 dark:hover:text-white"
              >
                <div className="mr-3 flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 transition-colors group-hover:bg-gray-200 dark:bg-gray-700 dark:group-hover:bg-gray-600">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 19l-7-7m0 0l7-7m-7 7h18"
                    />
                  </svg>
                </div>
                <span className="font-semibold">Back to Voucher</span>
              </button>
            </div>
            <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                  <svg
                    className="h-5 w-5 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                    />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Order Summary
                </h2>
                {cartItems.length > 0 && (
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-sm font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    {cartItems.length} item{cartItems.length > 1 ? "s" : ""}
                  </span>
                )}
              </div>

              {loading ? (
                <LoadingOverlay message="Loading cart items..." />
              ) : cartItems.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700">
                    <svg
                      className="h-8 w-8 text-gray-400 dark:text-gray-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                      />
                    </svg>
                  </div>
                  <h3 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">
                    Your cart is empty
                  </h3>
                  <p className="mb-6 text-gray-500 dark:text-gray-400">
                    Add some vouchers to get started
                  </p>
                  <Link
                    href="/viewVouchers"
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 19l-7-7m0 0l7-7m-7 7h18"
                      />
                    </svg>
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItems.map((item, index) => (
                    <div
                      key={item.id}
                      className="group rounded-lg border border-gray-100 p-4 transition-colors hover:border-gray-200 hover:bg-gray-50 dark:border-gray-600 dark:hover:border-gray-500 dark:hover:bg-gray-700"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-lg font-bold text-white dark:from-blue-600 dark:to-blue-700">
                            {item.voucherName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                              {item.voucherName}
                            </h3>
                            <div className="mt-1 flex items-center gap-4">
                              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
                                {item.voucherType}
                              </span>
                              <span className="text-sm text-gray-600 dark:text-gray-300">
                                Qty:{" "}
                                <span className="font-medium">
                                  {item.quantity}
                                </span>
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-gray-900 dark:text-white">
                            {item.linePrice.toFixed(2)}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {item.unitPrice.toFixed(2)} each
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Totals and Pay Button - 30% */}
          <div className="lg:w-[30%]">
            <div className="sticky top-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900">
                  <svg
                    className="h-5 w-5 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  Order Total
                </h3>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between py-2">
                  <span className="text-gray-600 dark:text-gray-300">
                    Subtotal:
                  </span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {subtotal.toFixed(2)}
                  </span>
                </div>

                <div className="border-t border-gray-200 pt-4 dark:border-gray-600">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      Total:
                    </span>
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                      {total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handlePay}
                disabled={cartItems.length === 0}
                className="mt-6 flex w-full transform items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-4 text-lg font-semibold text-white shadow-lg transition-all duration-200 hover:scale-105 hover:from-blue-700 hover:to-blue-700 hover:shadow-xl disabled:from-gray-400 disabled:to-gray-400 disabled:shadow-none disabled:hover:scale-100 dark:from-blue-700 dark:to-blue-700 dark:hover:from-blue-600 dark:hover:to-blue-600 dark:disabled:from-gray-600 dark:disabled:to-gray-600"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                Proceed to Payment
              </button>

              <div className="mt-4 text-center">
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  🔒 Secure payment powered by industry-leading encryption
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
