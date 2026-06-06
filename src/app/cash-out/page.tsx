'use client';

import LoadingOverlay from '@/components/LoadingOverlay';
import { API_BASE_URL } from '@/config/api';
import { useState, useEffect } from 'react';
import axios from 'axios';

import { getCashoutPercentages } from '@/lib/cashoutConfigApi';


interface CashOutForm {
  points: number;
  paymentMethod: 'BANK' | 'UPI';
  accountNumber: string;
  ifscCode: string;
  beneficiaryName: string;
  bankName: string;
  upiId: string;
}

interface CashOutResponse {
  userId: number;
  tenantId: number;
  points: number;
  amount: number;
  netAmount?: number; // Added to match backend response
  accountNumber: string;
  ifscCode: string;
  beneficiaryName: string;
  bankName: string;
  upiId: string;
}

export default function Page() {
  const [loading, setLoading] = useState(false);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [successData, setSuccessData] = useState<CashOutResponse | null>(null);
  const [error, setError] = useState<string>('');
  const [isCashoutEnabled, setIsCashoutEnabled] = useState<boolean | null>(null);
  const [formData, setFormData] = useState<CashOutForm>({
    points: 0,
    paymentMethod: 'BANK',
    accountNumber: '',
    ifscCode: '',
    beneficiaryName: '',
    bankName: '',
    upiId: ''
  });

  // GST, Charges, and Conversion Config State
  const [cashoutConfig, setCashoutConfig] = useState({ cashoutChargePercent: 2.5, gstPercent: 5 });
  const [pointToRupee, setPointToRupee] = useState(1);
  const [configLoading, setConfigLoading] = useState(false);

  const fetchCashoutConfig = async () => {
  const accessToken = localStorage.getItem('accessToken');
  const tenantIdRaw = localStorage.getItem('tenantId');

  // 🚨 HARD GUARD (this fixes the bug)
  if (!accessToken || !tenantIdRaw) {
    console.warn('Auth not ready, skipping cashout config fetch');
    return;
  }

  const tenantId = Number(tenantIdRaw);
  if (isNaN(tenantId)) return;

  setConfigLoading(true);
  try {
    const data = await getCashoutPercentages(tenantId);
    setCashoutConfig({
      cashoutChargePercent: data.chargesPercentage,
      gstPercent: data.gstPercentage,
    });
    setPointToRupee(data.conversionRate ?? 1);
  } catch (err) {
    console.error('Failed to fetch cashout config', err);
  } finally {
    setConfigLoading(false);
  }
};

  const userId = localStorage.getItem('userId');

  useEffect(() => {
    checkCashoutFeature();
    fetchAvailablePoints();
    fetchCashoutConfig();
  }, []);
// Calculation logic for GST and charges with dynamic conversion
const calculateCashout = (points: number) => {
  const baseAmount = points * pointToRupee;
  const cashoutCharge = (baseAmount * cashoutConfig.cashoutChargePercent) / 100;
  const gstAmount = (cashoutCharge * cashoutConfig.gstPercent) / 100;
  const totalDeduction = cashoutCharge + gstAmount;
  const finalAmount = baseAmount - totalDeduction;
  return { baseAmount, cashoutCharge, gstAmount, totalDeduction, finalAmount };
};

  const checkCashoutFeature = async () => {
    try {
      setLoading(true);
      const accessToken = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_BASE_URL}/api/v1/client/features/CASHOUT`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        }
      });
      setIsCashoutEnabled(response.data.enabled);
    } catch (error) {
      console.error('Error checking cashout feature:', error);
      setIsCashoutEnabled(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePoints = async () => {
    try {
      setLoading(true);
      const accessToken = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_BASE_URL}/api/v1/user-wallets`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        }
      });
      setAvailablePoints(response.data.balance);
    } catch (error) {
      console.error('Error fetching points:', error);
      setAvailablePoints(0);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    if (name === 'points') {
      const numValue = Number(value);
      // Prevent entering more than available points
      if (numValue > availablePoints) {
        setError(`Points cannot exceed available balance of ${availablePoints}`);
        return;
      }
      setFormData(prev => ({
        ...prev,
        [name]: numValue
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.points > availablePoints) {
      setError(`Points cannot exceed available balance of ${availablePoints}`);
      return;
    }

    if (formData.points <= 0) {
      setError('Points must be greater than 0');
      return;
    }

    // Validate based on payment method
    if (formData.paymentMethod === 'BANK') {
      if (!formData.accountNumber || !formData.ifscCode || !formData.beneficiaryName || !formData.bankName) {
        setError('Please fill in all bank account details');
        return;
      }
    } else if (formData.paymentMethod === 'UPI') {
      if (!formData.upiId) {
        setError('Please enter UPI ID');
        return;
      }
    }

    try {
      setLoading(true);
      const accessToken = localStorage.getItem('accessToken');
      
      // Prepare payload based on payment method
      const payload = {
        points: formData.points,
        mode: formData.paymentMethod, // Add mode field
        ...(formData.paymentMethod === 'BANK' ? {
          accountNumber: formData.accountNumber,
          ifscCode: formData.ifscCode,
          beneficiaryName: formData.beneficiaryName,
          bankName: formData.bankName,
          upiId: ''
        } : {
          upiId: formData.upiId,
          accountNumber: '',
          ifscCode: '',
          beneficiaryName: '',
          bankName: ''
        })
      };

      const response = await axios.post(
        `${API_BASE_URL}/api/v1/user-wallets/cashout`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          }
        }
      );

      const result: CashOutResponse = response.data;
      setSuccessData(result);
      setFormData({
        points: 0,
        paymentMethod: 'BANK',
        accountNumber: '',
        ifscCode: '',
        beneficiaryName: '',
        bankName: '',
        upiId: ''
      });
      setAvailablePoints(response.data.balance); // Refresh available points
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const errorMessage = error.response?.data?.message || '';
        const errorDetails = error.response?.data?.error || '';
        
        // Handle specific error cases
        if (errorMessage.includes('constraint') || errorDetails.includes('constraint')) {
          setError('Cashout feature is currently not available. The system configuration needs to be updated. Please contact support.');
        } else if (errorMessage.includes('insufficient') || errorMessage.includes('balance')) {
          setError('Insufficient balance. Please check your available points.');
        } else if (errorMessage.includes('invalid') && errorMessage.includes('account')) {
          setError('Invalid bank account details. Please verify your account information.');
        } else if (errorMessage.includes('invalid') && errorMessage.includes('upi')) {
          setError('Invalid UPI ID. Please enter a valid UPI ID (e.g., user@paytm).');
        } else if (error.response?.status === 403) {
          setError('You do not have permission to perform cashout. Please contact your administrator.');
        } else if (error.response?.status === 404) {
          setError('Cashout service not found. Please contact support.');
        } else if (error.response?.status === 500) {
          setError('Server error occurred. Please try again later or contact support.');
        } else {
          setError(errorMessage || 'Failed to process cash out. Please try again or contact support.');
        }
      } else {
        setError('Network error. Please check your connection and try again.');
      }
      console.error('Cash out error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingOverlay />;
  }

  if (isCashoutEnabled === false) {
    return (
      <div className="container mx-auto px-4 py-8 min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="max-w-2xl w-full">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
            {/* Header with gradient */}
            <div className="bg-gradient-to-r from-beige-400 via-orange-400 to-beige-400 p-1">
              <div className="bg-white dark:bg-gray-800 rounded-t-xl p-8 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-beige-100 to-orange-100 dark:from-beige-900/30 dark:to-orange-900/30 rounded-full mb-4 shadow-lg">
                  <svg className="w-10 h-10 text-beige-600 dark:text-beige-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
                  </svg>
                </div>
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  Cashout Temporarily Unavailable
                </h2>
                <div className="w-20 h-1 bg-gradient-to-r from-beige-400 to-orange-400 mx-auto rounded-full"></div>
              </div>
            </div>

            {/* Content */}
            <div className="p-8 space-y-6">
              <div className="bg-gradient-to-br from-beige-50 to-orange-50 dark:from-beige-900/10 dark:to-orange-900/10 border-l-4 border-beige-500 dark:border-beige-400 rounded-r-lg p-6">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="w-6 h-6 text-beige-600 dark:text-beige-400 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      What does this mean?
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                      The cashout feature is currently not available for your account. This may be temporary or require administrative approval.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                  </svg>
                  Next Steps
                </h3>
                <ul className="space-y-3 text-gray-700 dark:text-gray-300">
                  <li className="flex items-start">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 dark:text-blue-400 text-sm font-semibold">1</span>
                    </span>
                    <span>Contact your administrator for more information</span>
                  </li>
                  <li className="flex items-start">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 dark:text-blue-400 text-sm font-semibold">2</span>
                    </span>
                    <span>Check if there are any pending verification requirements</span>
                  </li>
                  <li className="flex items-start">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mr-3 mt-0.5">
                      <span className="text-blue-600 dark:text-blue-400 text-sm font-semibold">3</span>
                    </span>
                    <span>Your points remain safe and can be redeemed once the feature is enabled</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Additional info card */}
          <div className="mt-6 bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm rounded-lg p-4 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Have questions? Reach out to our support team for assistance.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (successData) {
    return (
      <div className="container mx-auto px-4 py-8 min-h-screen bg-white dark:bg-gray-900">
        <div className="max-w-2xl mx-auto">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mr-3">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-green-800 dark:text-green-400">Cash Out Successful!</h2>
            </div>
            <p className="text-green-700 dark:text-green-300 mb-6">
              Your money will be transferred to your account shortly.
            </p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Points Redeemed:</span>
                <span className="font-medium text-gray-900 dark:text-white">{successData.points}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Amount:</span>
                <span className="font-medium text-gray-900 dark:text-white">₹{typeof successData.netAmount === 'number' ? successData.netAmount.toFixed(2) : '0.00'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Beneficiary Name:</span>
                <span className="font-medium text-gray-900 dark:text-white">{successData.beneficiaryName}</span>
              </div>
              {successData.bankName && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Bank Name:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{successData.bankName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Account Number:</span>
                <span className="font-medium text-gray-900 dark:text-white">{successData.accountNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">IFSC Code:</span>
                <span className="font-medium text-gray-900 dark:text-white">{successData.ifscCode}</span>
              </div>
              {successData.upiId && (
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">UPI ID:</span>
                  <span className="font-medium text-gray-900 dark:text-white">{successData.upiId}</span>
                </div>
              )}
            </div>
            <button
              onClick={() => {
                setSuccessData(null);
                fetchAvailablePoints();
              }}
              className="mt-6 w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg transition-colors"
            >
              Make Another Cash Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 min-h-screen bg-white dark:bg-gray-900">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Cash Out</h1>
        <p className="text-gray-600 dark:text-gray-300">Redeem your reward points for cash</p>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="bg-white dark:bg-gray-800 shadow-lg rounded-xl overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-blue-50 dark:from-gray-700 dark:to-gray-600 border-b border-gray-200 dark:border-gray-600">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 flex items-center">
              Cash Out Request
            </h2>
          </div>
          
          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            {error && (
              <div className="bg-beige-50 dark:bg-beige-900/20 border-l-4 border-beige-500 text-beige-700 dark:text-beige-400 px-4 py-3 rounded-r-lg flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                </svg>
                {error}
              </div>
            )}

            {/* Points Section */}
            <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl">
              <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"></path>
                </svg>
                Reward Points
              </h3>
              <div className="relative">
                <input
                  type="number"
                  name="points"
                  value={formData.points || ''}
                  onChange={handleInputChange}
                  max={availablePoints}
                  min="1"
                  required
                  className="w-full pl-12 pr-4 py-4 text-lg border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all"
                  placeholder={`Enter points (Max: ${availablePoints.toLocaleString()})`}
                />
              </div>
              {/* Calculation summary for GST and charges */}
              {formData.points > 0 && !isNaN(formData.points) && (
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm">
                  <div>Base Amount (1 Point = ₹{pointToRupee.toFixed(2)}): ₹{calculateCashout(formData.points).baseAmount.toFixed(2)}</div>
                  <div>Cashout Charge ({cashoutConfig.cashoutChargePercent}%): -₹{calculateCashout(formData.points).cashoutCharge.toFixed(2)}</div>
                  <div>GST on Charge ({cashoutConfig.gstPercent}%): -₹{calculateCashout(formData.points).gstAmount.toFixed(2)}</div>
                  <div className="font-semibold">Amount You Receive: ₹{calculateCashout(formData.points).finalAmount.toFixed(2)}</div>
                </div>
              )}
            </div>

            {/* Payment Method Selection */}
            <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl">
              <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path>
                </svg>
                Payment Method *
              </h3>
              <div className="relative">
                <select
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={(e) => {
                    setFormData(prev => ({
                      ...prev,
                      paymentMethod: e.target.value as 'BANK' | 'UPI',
                      // Clear fields when switching methods
                      accountNumber: '',
                      ifscCode: '',
                      beneficiaryName: '',
                      bankName: '',
                      upiId: ''
                    }));
                    setError('');
                  }}
                  required
                  className="w-full pl-12 pr-4 py-4 text-lg border-2 border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all appearance-none cursor-pointer"
                >
                  <option value="BANK">Bank Account Transfer</option>
                  <option value="UPI">UPI Transfer</option>
                </select>
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path>
                  </svg>
                </div>
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                  </svg>
                </div>
              </div>
            </div>

            {/* Conditional Bank Details Section */}
            {formData.paymentMethod === 'BANK' && (
              <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl">
                <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                  <svg className="w-5 h-5 text-green-600 dark:text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                  </svg>
                  Bank Account Details
                </h3>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Bank Name *
                    </label>
                    <input
                      type="text"
                      name="bankName"
                      value={formData.bankName}
                      onChange={handleInputChange}
                      required={formData.paymentMethod === 'BANK'}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all"
                      placeholder="e.g. State Bank of India"
                    />
                    <div className="absolute left-4 top-9 transform translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                      </svg>
                    </div>
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Account Number *
                    </label>
                    <input
                      type="text"
                      name="accountNumber"
                      value={formData.accountNumber}
                      onChange={handleInputChange}
                      required={formData.paymentMethod === 'BANK'}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all"
                      placeholder="Enter account number"
                    />
                    <div className="absolute left-4 top-9 transform translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      IFSC Code *
                    </label>
                    <input
                      type="text"
                      name="ifscCode"
                      value={formData.ifscCode}
                      onChange={handleInputChange}
                      required={formData.paymentMethod === 'BANK'}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all"
                      placeholder="e.g. SBI0001234"
                    />
                    <div className="absolute left-4 top-9 transform translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                      </svg>
                    </div>
                  </div>

                  <div className="relative">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Beneficiary Name *
                    </label>
                    <input
                      type="text"
                      name="beneficiaryName"
                      value={formData.beneficiaryName}
                      onChange={handleInputChange}
                      required={formData.paymentMethod === 'BANK'}
                      className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all"
                      placeholder="Account holder name"
                    />
                    <div className="absolute left-4 top-9 transform translate-y-1/2">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Conditional UPI Section */}
            {formData.paymentMethod === 'UPI' && (
              <div className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl">
                <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                  <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                  </svg>
                  UPI Details
                </h3>
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    UPI ID *
                  </label>
                  <input
                    type="text"
                    name="upiId"
                    value={formData.upiId}
                    onChange={handleInputChange}
                    required={formData.paymentMethod === 'UPI'}
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition-all"
                    placeholder="e.g. user@paytm, user@gpay, user@phonepe"
                  />
                  <div className="absolute left-4 top-9 transform translate-y-1/2">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
                    </svg>
                  </div>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                  Enter your UPI ID (e.g., yourname@paytm, yourname@gpay, yourname@phonepe)
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button
                type="button"
                onClick={() => {
                  setFormData({
                    points: 0,
                    paymentMethod: 'BANK',
                    accountNumber: '',
                    ifscCode: '',
                    beneficiaryName: '',
                    bankName: '',
                    upiId: ''
                  });
                  setError('');
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-800 dark:text-white py-4 px-6 rounded-xl transition-all font-medium flex items-center justify-center"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                </svg>
                Clear Form
              </button>
              <button
                type="submit"
                disabled={loading || formData.points <= 0}
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 text-white py-4 px-6 rounded-xl transition-all font-medium flex items-center justify-center shadow-lg"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  <>
                    Process Cash Out
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
