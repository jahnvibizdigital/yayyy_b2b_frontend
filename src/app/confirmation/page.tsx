"use client";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ConfirmationPage() {
  const router = useRouter();
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'confirmation' | 'failed' | 'success'>('pending');
  const [isUpiPayment, setIsUpiPayment] = useState(false);

  useEffect(() => {
    const details = localStorage.getItem('orderDetails');
    if (details) {
      const orderData = JSON.parse(details);
      setOrderDetails(orderData);
      
      // Check URL parameters first
      const urlParams = new URLSearchParams(window.location.search);
      const status = urlParams.get('status');
      const orderId = urlParams.get('orderId');
      
      if (status === 'success' || status === 'confirmation') {
        setPaymentStatus('success');
        const updatedDetails = { 
          ...orderData, 
          status: 'PENDING_APPROVAL',
          orderId: orderId || orderData.orderId
        };
        setOrderDetails(updatedDetails);
        localStorage.setItem('orderDetails', JSON.stringify(updatedDetails));
        setIsLoading(false);
      } else if (status === 'fail' || status === 'failed' || status === 'error') {
        setPaymentStatus('failed');
        setIsLoading(false);
      } else if (orderData.status === "PENDING_APPROVAL" && !orderData.paymentLinkUrl) {
        // Direct wallet payment
        setPaymentStatus('success');
        setIsLoading(false);
      } else if (orderData.paymentLinkUrl) {
        // UPI payment - start listening
        setPaymentStatus('pending');
        setIsUpiPayment(true);
        setIsLoading(false);
        startPaymentStatusCheck();
      } else {
        setIsLoading(false);
      }
    } else {
      router.push('/viewVouchers');
    }
  }, [router]);

  const startPaymentStatusCheck = () => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'PAYMENT_SUCCESS') {
        setPaymentStatus('success');
        const updatedDetails = { ...orderDetails, status: 'PENDING_APPROVAL' };
        setOrderDetails(updatedDetails);
        localStorage.setItem('orderDetails', JSON.stringify(updatedDetails));
      } else if (event.data.type === 'PAYMENT_FAILED') {
        setPaymentStatus('failed');
      }
    };

    window.addEventListener('message', handleMessage);

    const checkUrlParams = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const status = urlParams.get('status');
      const orderId = urlParams.get('orderId');
      
      if (status === 'success' || status === 'confirmation') {
        setPaymentStatus('success');
        const updatedDetails = { 
          ...orderDetails, 
          status: 'PENDING_APPROVAL',
          orderId: orderId || orderDetails?.orderId
        };
        setOrderDetails(updatedDetails);
        localStorage.setItem('orderDetails', JSON.stringify(updatedDetails));
      } else if (status === 'fail' || status === 'failed' || status === 'error') {
        setPaymentStatus('failed');
      }
    };

    checkUrlParams();
    const interval = setInterval(checkUrlParams, 3000);

    return () => {
      window.removeEventListener('message', handleMessage);
      clearInterval(interval);
    };
  };

  const handleViewVouchers = () => {
    localStorage.removeItem('orderDetails');
    router.push('/viewVouchers');
  };

  const handleBackToHome = () => {
    localStorage.removeItem('orderDetails');
    router.push('/');
  };

  if (isLoading || (isUpiPayment && paymentStatus === 'pending')) {
    return (
      <>
        <Breadcrumb pageName="Processing Payment" />
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-9 dark:from-gray-900 dark:to-gray-800">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
              
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-8 text-center">
                <div className="flex items-center justify-center mb-4">
                  <svg className="w-16 h-16 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"></circle>
                    <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75"></path>
                  </svg>
                </div>
                
                <h1 className="text-3xl font-bold text-white mb-2">Processing Payment...</h1>
                <p className="text-xl text-white opacity-90">Please complete the payment in the new window</p>
              </div>

              <div className="p-8">
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-xl p-6 mb-6">
                  <div className="flex items-center text-blue-800 dark:text-blue-200">
                    <svg className="w-5 h-5 mr-2 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25"></circle>
                      <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75"></path>
                    </svg>
                    <div>
                      <p className="font-semibold">Payment in Progress</p>
                      <p className="text-sm mt-1">
                        {isUpiPayment 
                          ? "Complete your UPI payment in the opened window. This page will update automatically once payment is successful."
                          : "Processing your payment request..."
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {isUpiPayment && (
                  <div className="flex justify-center">
                    <button
                      onClick={() => {
                        localStorage.removeItem('orderDetails');
                        router.push('/checkout');
                      }}
                      className="flex items-center justify-center px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 font-semibold rounded-xl transition-colors duration-200"
                    >
                      Cancel Payment
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Breadcrumb pageName="Order Confirmation" />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-9 dark:from-gray-900 dark:to-gray-800">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
            
            <div className={`px-6 py-8 text-center ${
              paymentStatus === 'success' || paymentStatus === 'confirmation'
                ? 'bg-gradient-to-r from-green-500 to-green-600' 
                : paymentStatus === 'failed'
                ? 'bg-gradient-to-r from-red-500 to-red-600'
                : 'bg-gradient-to-r from-blue-500 to-blue-600'
            }`}>
              <div className="flex items-center justify-center mb-4">
                {(paymentStatus === 'success' || paymentStatus === 'confirmation') && (
                  <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                {paymentStatus === 'failed' && (
                  <svg className="w-16 h-16 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </div>
              
              <h1 className="text-3xl font-bold text-white mb-2">
                {(paymentStatus === 'success' || paymentStatus === 'confirmation') && 'Payment Successful!'}
                {paymentStatus === 'failed' && 'Payment Failed'}
              </h1>
              
              <p className="text-xl text-white opacity-90">
                {(paymentStatus === 'success' || paymentStatus === 'confirmation') && 'Your order has been placed successfully'}
                {paymentStatus === 'failed' && 'There was an issue with your payment'}
              </p>
            </div>

            <div className="p-8">
              {(paymentStatus === 'success' || paymentStatus === 'confirmation') && orderDetails && (
                <>
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Order Confirmed!</h2>
                    <p className="text-gray-600 dark:text-gray-400">Your voucher will be available shortly</p>
                  </div>

                  <div className="space-y-4 mb-8">
                    <div className="bg-gradient-to-r from-blue-50 to-blue-50 dark:from-blue-900/20 dark:to-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">Order ID</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{orderDetails.orderId || 'Processing...'}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                            <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                            Confirmed
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-blue-50 to-pink-50 dark:from-blue-900/20 dark:to-pink-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900 dark:text-white">Payment Method</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {orderDetails.walletAmount > 0 && orderDetails.upiAmount > 0 ? 'Hybrid Payment' :
                               orderDetails.walletAmount > 0 ? 'Wallet Points' : 'UPI Payment'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {orderDetails.walletAmount > 0 && orderDetails.upiAmount > 0 ? (
                            <div className="space-y-1">
                              <div className="text-xs text-gray-500 dark:text-gray-400">Wallet: {orderDetails.walletAmount}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">UPI: ₹{orderDetails.upiAmount}</div>
                            </div>
                          ) : (
                            <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                              <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200 dark:border-emerald-700 rounded-2xl p-6 mb-8">
                    <div className="flex items-start space-x-4">
                      <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-emerald-800 dark:text-emerald-200 mb-2">What's Next?</h4>
                        <ul className="space-y-2 text-sm text-emerald-700 dark:text-emerald-300">
                          <li className="flex items-center">
                            <svg className="w-4 h-4 mr-2 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            Your voucher is being processed
                          </li>
                          <li className="flex items-center">
                            <svg className="w-4 h-4 mr-2 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            You'll receive an email confirmation
                          </li>

                        </ul>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {paymentStatus === 'failed' && (
                <>
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Payment Failed</h2>
                    <p className="text-gray-600 dark:text-gray-400">Don't worry, let's try that again</p>
                  </div>

                  <div className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-900/20 dark:to-orange-900/20 border border-red-200 dark:border-red-700 rounded-2xl p-6 mb-8">
                    <div className="flex items-start space-x-4">
                      <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-red-800 dark:text-red-200 mb-2">What happened?</h4>
                        <p className="text-sm text-red-700 dark:text-red-300 mb-3">
                          Your payment couldn't be processed. This could be due to insufficient funds, network issues, or other technical problems.
                        </p>
                        <p className="text-sm text-red-600 dark:text-red-400">
                          No charges have been made to your account.
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                {(paymentStatus === 'success' || paymentStatus === 'confirmation') && (
                  <button
                    onClick={handleViewVouchers}
                    className="flex-1 group relative overflow-hidden bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl"
                  >
                    <div className="flex items-center justify-center">
                      <svg className="w-5 h-5 mr-2 group-hover:animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                      </svg>
                      View My Vouchers
                    </div>
                  </button>
                )}
                
                <button
                  onClick={handleBackToHome}
                  className="flex-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-semibold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex items-center justify-center">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                    Back to Home
                  </div>
                </button>

                {paymentStatus === 'failed' && (
                  <button
                    onClick={() => router.push('/checkout')}
                    className="flex-1 group relative overflow-hidden bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-semibold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl"
                  >
                    <div className="flex items-center justify-center">
                      <svg className="w-5 h-5 mr-2 group-hover:rotate-180 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Try Again
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
