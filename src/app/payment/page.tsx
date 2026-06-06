"use client";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { walletService } from "@/services/walletService";
import { API_BASE_URL } from "@/config/api";
import axios from "axios";

interface PaymentMethod {
  id: string;
  name: string;
  type: "wallet" | "upi" | "combined";
}

export default function PaymentPage() {
  const router = useRouter();
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [pointsNeeded, setPointsNeeded] = useState<number>(0);
  const [walletPoints, setWalletPoints] = useState<number>(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<string>("");
  const [walletPointsToUse, setWalletPointsToUse] = useState<number>(0);
  const [remainingAmount, setRemainingAmount] = useState<number>(0);
  const [isProcessingPayment, setIsProcessingPayment] =
    useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [customerPhoneNo, setCustomerPhoneNo] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const paymentMethods: PaymentMethod[] = [
    { id: "wallet", name: "Wallet Points Only", type: "wallet" },
    { id: "upi", name: "UPI Payment", type: "upi" },
    { id: "combined", name: "Wallet Points + UPI", type: "combined" },
  ];

  useEffect(() => {
    // Get amount from localStorage (set by checkout page)
    const paymentData = localStorage.getItem("paymentData");

    if (paymentData) {
      const { totalAmount: amount, items } = JSON.parse(paymentData);
      if (amount && amount > 0) {
        setTotalAmount(parseFloat(amount));

        // Calculate total points needed from all items
        const totalPointsNeeded =
          items?.reduce((total: number, item: any) => {
            return total + (item.pointsNeeded || 0);
          }, 0) || parseFloat(amount);

        setPointsNeeded(totalPointsNeeded);
        setRemainingAmount(parseFloat(amount));
      } else {
        // Redirect to checkout if no valid amount
        router.push("/checkout");
        return;
      }
    } else {
      // Redirect to checkout if no payment data found
      router.push("/checkout");
      return;
    }

    // Auto-fill customer data from userData in localStorage
    const userDataString = localStorage.getItem("userData");
    if (userDataString) {
      try {
        const userData = JSON.parse(userDataString);
        if (userData.name) setCustomerName(userData.name);
        if (userData.email) setCustomerEmail(userData.email);
        // Phone number might not be in userData, leave empty if not available
      } catch (error) {
        console.error("Error parsing userData:", error);
      }
    }

    fetchWalletPoints();
  }, [router]);

  useEffect(() => {
    // Calculate remaining amount based on points not covered by wallet
    const flooredWalletPoints = Math.floor(walletPointsToUse);
    const pointsRemaining = pointsNeeded - flooredWalletPoints;
    const remainingAmountCalculated = (pointsRemaining / pointsNeeded) * totalAmount;
    setRemainingAmount(Math.max(0, remainingAmountCalculated));
  }, [totalAmount, walletPointsToUse, pointsNeeded]);

  // Auto-select wallet payment and set points when sufficient points are available
  useEffect(() => {
    if (walletPoints >= pointsNeeded && pointsNeeded > 0) {
      setSelectedPaymentMethod("wallet");
      setWalletPointsToUse(Math.floor(pointsNeeded));
    } 
    else if (walletPoints === 0) {
      // Auto-select UPI when no wallet points available
      setSelectedPaymentMethod("upi");
    } else if (walletPoints > 0 && walletPoints < pointsNeeded) {
      // Auto-select combined when partial wallet points available
      setSelectedPaymentMethod("combined");
      setWalletPointsToUse(Math.floor(walletPoints));
    }
  }, [walletPoints, pointsNeeded]);

  const fetchWalletPoints = async () => {
    try {
      const points = await walletService.getWalletBalance();
      setWalletPoints(Math.floor(points.balance || 0));
    } catch (error) {
      console.error("Error fetching wallet balance:", error);
      setWalletPoints(0);
    }
  };

  const callCheckoutAPI = async (walletAmount: number, upiAmount: number) => {
    const checkoutPayload = {
      walletAmount,
      upiAmount,
      customerPhoneNo: customerPhoneNo || "",
      customerEmail: customerEmail || "",
      customerName: customerName || "",
    };

    const response = await axios.post(
      `${API_BASE_URL}/api/v1/checkout`,
      checkoutPayload,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    return response.data;
  };

  const handlePayment = async () => {
    setIsProcessingPayment(true);
    setErrorMessage("");

    try {
      let walletAmount = 0;
      let upiAmount = 0;

      if (selectedPaymentMethod === "wallet") {
        walletAmount = Math.floor(walletPointsToUse);
        upiAmount = 0;
      } else if (selectedPaymentMethod === "upi") {
        walletAmount = 0;
        upiAmount = totalAmount;
      } else if (selectedPaymentMethod === "combined") {
        walletAmount = Math.floor(walletPointsToUse);
        const flooredWalletPoints = Math.floor(walletPointsToUse);
        const pointsRemaining = pointsNeeded - flooredWalletPoints;
        upiAmount = (pointsRemaining / pointsNeeded) * totalAmount;
      } else {
        alert("Please select a payment method");
        return;
      }

      const result = await callCheckoutAPI(walletAmount, upiAmount);
      console.log(result);

      if (selectedPaymentMethod === "wallet") {
        if (result.status === "PENDING_APPROVAL") {
          localStorage.setItem("orderDetails", JSON.stringify(result));
          router.push("/confirmation");
          localStorage.removeItem("paymentData");
        } else {
          setErrorMessage("Something went wrong with wallet payment. Please try again or contact support.");
        }
      } else if (selectedPaymentMethod === "upi" || selectedPaymentMethod === "combined") {
        if (result.paymentLinkUrl) {
          localStorage.setItem("orderDetails", JSON.stringify(result));
          window.location.href = result.paymentLinkUrl;
          localStorage.removeItem("paymentData");
        } else {
          setErrorMessage(`Something went wrong with ${selectedPaymentMethod} payment. Please try again or contact support.`);
        }
      }
    } catch (error) {
      console.error("Payment failed:", error);
      if (axios.isAxiosError(error)) {
        const errorMessage = error.response?.data?.message || error.message || "Payment failed";
        setErrorMessage(`Payment failed: ${errorMessage}`);
      } else {
        setErrorMessage("Payment failed. Please try again.");
      }
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const isPaymentValid = () => {
    if (selectedPaymentMethod === "wallet") {
      return Math.floor(walletPointsToUse) >= Math.floor(pointsNeeded);
    }
    if (selectedPaymentMethod === "upi") {
      return true;
    }
    if (selectedPaymentMethod === "combined") {
      return Math.floor(walletPointsToUse) > 0 && remainingAmount > 0;
    }
    return false;
  };

  return (
    <>
      <Breadcrumb pageName="Payment" />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-9 dark:from-gray-900 dark:to-gray-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-6">
            <button
              onClick={() => router.back()}
              className="group flex items-center text-gray-600 transition-colors duration-200 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            >
              <svg
                className="mr-2 h-5 w-5 transform transition-transform duration-200 group-hover:-translate-x-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              <span className="font-medium">Back to Checkout</span>
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-700 dark:bg-red-900/20">
              <div className="flex items-start">
                <svg
                  className="mr-3 h-5 w-5 flex-shrink-0 text-red-600 dark:text-red-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800 dark:text-red-200">
                    {errorMessage}
                  </p>
                </div>
                <button
                  onClick={() => setErrorMessage("")}
                  className="ml-3 flex-shrink-0 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200"
                >
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
            {/* Payment Summary Card */}
            <div className="lg:col-span-2">
              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                <div className="bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-4 dark:from-blue-700 dark:to-blue-700">
                  <h2 className="flex items-center text-xl text-white">
                    <svg
                      className="mr-2 h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                    </svg>
                    Payment Summary
                  </h2>
                </div>

                <div className="space-y-4 p-6">
                  <div className="flex items-center justify-between border-b border-gray-100 py-3 dark:border-gray-600">
                    <span className="text-gray-600 dark:text-gray-300">
                      Total Amount:
                    </span>
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                      ₹{totalAmount.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-b border-gray-100 py-3 dark:border-gray-600">
                    <span className="text-gray-600 dark:text-gray-300">
                      Points Needed:
                    </span>
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-lg font-semibold text-orange-600 dark:bg-orange-900/30 dark:text-orange-400">
                      {pointsNeeded} points
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-b border-gray-100 py-3 dark:border-gray-600">
                    <span className="flex items-center text-gray-600 dark:text-gray-300">
                      <svg
                        className="mr-2 h-4 w-4 text-green-500 dark:text-green-400"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Available:
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-lg font-semibold ${
                        walletPoints >= pointsNeeded
                          ? "bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                      }`}
                    >
                      {walletPoints} points
                      {walletPoints >= pointsNeeded && (
                        <span className="ml-2 rounded-full bg-green-600 px-2 py-0.5 text-xs text-white">
                          Sufficient
                        </span>
                      )}
                    </span>
                  </div>

                  {walletPointsToUse > 0 && (
                    <>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-gray-600 dark:text-gray-300">
                          Wallet Points Used:
                        </span>
                        <span className="text-lg font-semibold text-blue-600 dark:text-blue-400">
                          -₹{walletPointsToUse}
                        </span>
                      </div>
                      <div className="-mx-6 flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-600 dark:bg-gray-700">
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          Remaining Amount:
                        </span>
                        <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
                          ₹{remainingAmount.toFixed(2)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Customer Information */}
              <div className="mt-8 space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                <h4 className="mb-4 flex items-center text-lg font-semibold text-gray-800 dark:text-white">
                  <svg
                    className="mr-2 h-5 w-5 text-blue-600 dark:text-blue-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Customer Information (Optional)
                </h4>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-600 dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-600 dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-400"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={customerPhoneNo}
                    onChange={(e) => setCustomerPhoneNo(e.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-600 dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-400"
                  />
                </div>
              </div>
            </div>

            {/* Payment Form */}
            <div className="lg:col-span-3">
              <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                <div className="bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-4 dark:from-blue-700 dark:to-blue-700">
                  <h3 className="flex items-center text-xl text-white">
                    <svg
                      className="mr-2 h-6 w-6"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-2 2v8a3 3 0 002 2z"
                      />
                    </svg>
                    Select Payment Method
                  </h3>
                </div>

                <div className="p-6">
                  {/* Payment Methods */}
                  <div className="mb-8 space-y-4">
                    {walletPoints >= pointsNeeded && pointsNeeded > 0 && (
                      <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-700 dark:bg-green-900/20">
                        <div className="flex items-center text-green-800 dark:text-green-200">
                          <svg
                            className="mr-2 h-5 w-5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="font-semibold">
                            Great! You have sufficient wallet points. Payment will be processed using wallet points only.
                          </span>
                        </div>
                      </div>
                    )}

                    {walletPoints > 0 && walletPoints < pointsNeeded && (
                      <div className="mb-4 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-700 dark:bg-orange-900/20">
                        <div className="flex items-center text-orange-800 dark:text-orange-200">
                          <svg
                            className="mr-2 h-5 w-5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1H9z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="font-semibold">
                            Insufficient wallet points.
                          </span>
                        </div>
                      </div>
                    )}

                    {paymentMethods
                      .filter((method) => {
                        const isWalletSufficient = walletPoints >= pointsNeeded && pointsNeeded > 0;

                        // If wallet has sufficient balance, only show wallet payment option
                        if (isWalletSufficient) {
                          return method.type === "wallet";
                        }

                        // If no wallet points, only show UPI
                        if (walletPoints === 0) {
                          return method.type === "upi";
                        }

                        // If partial wallet points, show upi and combined
                        if (walletPoints < pointsNeeded) {
                          return method.type !== "wallet";
                        }

                        return true;
                      })
                      .map((method) => {
                        const isDisabled = method.type === "wallet" && walletPoints < pointsNeeded;

                        return (
                          <div
                            key={method.id}
                            className={`relative cursor-pointer rounded-xl border-2 p-4 transition-all duration-200 ${
                              selectedPaymentMethod === method.id
                                ? "border-blue-500 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/20"
                                : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:hover:border-gray-500 dark:hover:bg-gray-700"
                            } ${isDisabled ? "cursor-not-allowed opacity-50" : ""}`}
                          >
                            <label
                              htmlFor={method.id}
                              className="flex cursor-pointer items-center"
                            >
                              <input
                                type="radio"
                                id={method.id}
                                name="paymentMethod"
                                value={method.id}
                                checked={selectedPaymentMethod === method.id}
                                onChange={(e) =>
                                  setSelectedPaymentMethod(e.target.value)
                                }
                                className="sr-only"
                                disabled={isDisabled}
                              />
                              <div
                                className={`mr-4 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                  selectedPaymentMethod === method.id
                                    ? "border-blue-500 bg-blue-500 dark:border-blue-400 dark:bg-blue-400"
                                    : "border-gray-300 dark:border-gray-600"
                                }`}
                              >
                                {selectedPaymentMethod === method.id && (
                                  <div className="h-2 w-2 rounded-full bg-white"></div>
                                )}
                              </div>

                              <div className="flex-1">
                                <div className="flex items-center">
                                  {method.type === "wallet" && (
                                    <svg
                                      className="mr-2 h-5 w-5 text-green-500 dark:text-green-400"
                                      fill="currentColor"
                                      viewBox="0 0 20 20"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  )}
                                  {method.type === "upi" && (
                                    <svg
                                      className="mr-2 h-5 w-5 text-blue-500 dark:text-blue-400"
                                      fill="currentColor"
                                      viewBox="0 0 20 20"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  )}
                                  {method.type === "combined" && (
                                    <svg
                                      className="mr-2 h-5 w-5 text-blue-500"
                                      fill="currentColor"
                                      viewBox="0 0 20 20"
                                    >
                                      <path
                                        fillRule="evenodd"
                                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                                        clipRule="evenodd"
                                      />
                                    </svg>
                                  )}
                                  <span
                                    className={`font-medium ${isDisabled ? "text-gray-400 dark:text-gray-500" : "text-gray-800 dark:text-white"}`}
                                  >
                                    {method.name}
                                  </span>
                                </div>
                              </div>
                            </label>
                          </div>
                        );
                      })}
                  </div>

                  {/* Wallet Points Input */}
                  {(selectedPaymentMethod === "wallet" ||
                    selectedPaymentMethod === "combined") && (
                    <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-6 dark:border-green-700 dark:bg-green-900/20">
                      <label className="mb-3 block text-sm font-semibold text-green-800 dark:text-green-200">
                        <svg
                          className="mr-2 inline h-4 w-4"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Wallet Points to Use
                      </label>
                      <div className="w-full rounded-xl border-2 border-green-300 bg-gray-100 px-4 py-3 text-gray-900 dark:border-green-600 dark:bg-gray-600 dark:text-white">
                        {Math.floor(walletPointsToUse)} points
                      </div>
                      {walletPoints >= pointsNeeded &&
                        selectedPaymentMethod === "wallet" && (
                          <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                            Using full payment amount from wallet points
                          </p>
                        )}
                      {selectedPaymentMethod === "combined" && (
                        <p className="mt-2 text-sm text-blue-600 dark:text-blue-400">
                          Remaining ₹{remainingAmount.toFixed(2)} will be paid via UPI
                        </p>
                      )}
                    </div>
                  )}

                  {/* Payment Button */}
                  <button
                    onClick={handlePayment}
                    disabled={!isPaymentValid() || isProcessingPayment}
                    className="flex w-full transform items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-600 px-6 py-4 text-lg font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-1 hover:from-blue-700 hover:to-blue-700 hover:shadow-xl disabled:transform-none disabled:cursor-not-allowed disabled:bg-gray-400 disabled:from-gray-400 disabled:to-gray-400 disabled:shadow-none dark:from-blue-700 dark:to-blue-700 dark:hover:from-blue-600 dark:hover:to-blue-600 dark:disabled:from-gray-600 dark:disabled:to-gray-600"
                  >
                    {isProcessingPayment ? (
                      <>
                        <div className="mr-2 h-5 w-5 animate-spin rounded-full border-b-2 border-white"></div>
                        Processing Payment...
                      </>
                    ) : (
                      <>
                        <svg
                          className="mr-2 h-5 w-5"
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
                        {selectedPaymentMethod === "wallet"
                          ? `Pay ₹${totalAmount.toFixed(2)} with ${Math.floor(walletPointsToUse)} Wallet Points`
                          : selectedPaymentMethod === "upi"
                            ? `Pay ₹${totalAmount.toFixed(2)} via UPI`
                            : selectedPaymentMethod === "combined"
                              ? `Pay ₹${remainingAmount.toFixed(2)} via UPI (₹${Math.floor(walletPointsToUse)} from wallet)`
                              : "Select Payment Method"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
