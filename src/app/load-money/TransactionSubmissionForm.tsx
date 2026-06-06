"use client";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { submitTransactionDetails } from "@/lib/balanceApi";
import { API_BASE_URL } from "@/config/api";

interface TransactionFormData {
  amount: string;
  transactionType: string;
  transactionNumber: string;
  file: File | null;
}

interface TransactionSubmissionFormProps {
  onSubmit?: (data: TransactionFormData) => Promise<void>;
}

export default function TransactionSubmissionForm({ onSubmit }: TransactionSubmissionFormProps) {
  const [formData, setFormData] = useState<TransactionFormData>({
    amount: '',
    transactionType: 'NEFT',
    transactionNumber: '',
    file: null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [conversionRate, setConversionRate] = useState<number | null>(null);
  const [loadingRate, setLoadingRate] = useState(true);

  useEffect(() => {
    fetchConversionRate();
  }, []);

  const fetchConversionRate = async () => {
    try {
      setLoadingRate(true);
      const token = localStorage.getItem("accessToken");
      const tenantId = localStorage.getItem("tenantId");

      const response = await axios.get(`${API_BASE_URL}/api/v1/vouchers/points-to-inr/${tenantId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      setConversionRate(response.data.converstionRate || response.data.conversionRate); // Handle potential typo in API
    } catch (error) {
      console.error('Failed to fetch conversion rate:', error);
    } finally {
      setLoadingRate(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let newValue = value;
    
    // Only allow alphanumeric for transactionNumber and enforce length limits
    if (name === "transactionNumber") {
      newValue = value.replace(/[^a-zA-Z0-9]/g, "");
      
      // Enforce maximum length based on transaction type
      const maxLength = formData.transactionType === "RTGS" ? 22 : 16;
      if (newValue.length > maxLength) {
        newValue = newValue.substring(0, maxLength);
      }
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: newValue
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFormData(prev => ({
      ...prev,
      file
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    
    try {
      if (onSubmit) {
        await onSubmit(formData);
      } else {
        // Default API submission using balanceApi
        await submitTransactionDetails(formData);
      }
      
      setSubmitSuccess(true);
      // Reset form after successful submission
      setFormData({
        amount: '',
        transactionType: 'NEFT',
        transactionNumber: '',
        file: null
      });
      
      // Reset file input
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) {
        fileInput.value = '';
      }
      
      // Clear success message after 5 seconds
      setTimeout(() => setSubmitSuccess(false), 5000);
    } catch (error) {
      console.error('Submission error:', error);
      let errorMessage = 'An unexpected error occurred. Please try again.';
      
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      }
      
      setSubmitError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      amount: '',
      transactionType: 'NEFT',
      transactionNumber: '',
      file: null
    });
    setSubmitError(null);
    setSubmitSuccess(false);
    
    // Reset file input
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  return (
    <div className="p-6 dark:bg-gray-900">
      <div className="rounded-lg bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg border border-gray-100 dark:from-gray-800 dark:to-gray-900 dark:border-gray-700 dark:shadow-card dark:bg-gray-800">
        <div className="flex items-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-orange-500 to-orange-600 mr-4">
            <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-black dark:text-white">
            Submit Transaction Details
          </h2>
        </div>

        {/* Success Message */}
        {submitSuccess && (
          <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <svg className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-green-800 dark:text-green-200">Transaction details submitted successfully!</h3>
                <p className="text-sm text-green-700 dark:text-green-300 mt-1">Your transaction is being processed and will be verified shortly.</p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {submitError && (
          <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <svg className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">Submission failed</h3>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">{submitError}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <svg className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <p className="text-sm text-green-800 dark:text-green-200 font-medium">
              After completing your bank transfer, please submit the transaction details below for verification and faster processing.
            </p>
          </div>
        </div>

        {/* Conversion Rate Display */}
        {conversionRate && (
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <svg className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="text-sm font-medium text-blue-800 dark:text-blue-200">Current Conversion Rate</h3>
                <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                  1 Point = ₹{conversionRate.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Amount Field */}
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                <div className="flex items-center">
                  <svg className="h-4 w-4 text-gray-500 dark:text-gray-300 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                  </svg>
                  Amount Transferred
                </div>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-300">₹</span>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-3 rounded-lg border border-gray-300 bg-white text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:border-primary dark:placeholder-gray-400"
                  required
                  min="0"
                  step="0.01"
                />
              </div>
              {conversionRate && formData.amount && (
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                  ≈ {(parseFloat(formData.amount) / conversionRate)} Points
                </p>
              )}
            </div>

            {/* Transaction Type Field */}
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                <div className="flex items-center">
                  <svg className="h-4 w-4 text-gray-500 dark:text-gray-300 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                  Transaction Type
                </div>
              </label>
              <select
                name="transactionType"
                value={formData.transactionType}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:border-primary"
                required
              >
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
              </select>
            </div>

            {/* Transaction Number Field */}
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                <div className="flex items-center">
                  <svg className="h-4 w-4 text-gray-500 dark:text-gray-300 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                  </svg>
                  Transaction Reference Number
                </div>
              </label>
              <input
                type="text"
                name="transactionNumber"
                value={formData.transactionNumber}
                onChange={handleInputChange}
                placeholder="Enter transaction reference number"
                maxLength={formData.transactionType === "RTGS" ? 22 : 16}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:border-primary dark:placeholder-gray-400"
                required
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {formData.transactionType === "RTGS" 
                  ? `Maximum 22 characters (${formData.transactionNumber.length}/22)`
                  : `Maximum 16 characters (${formData.transactionNumber.length}/16)`
                }
              </p>
            </div>

            {/* File Upload Field */}
            <div>
              <label className="mb-2 block text-sm font-medium text-black dark:text-white">
                <div className="flex items-center">
                  <svg className="h-4 w-4 text-gray-500 dark:text-gray-300 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                  Transaction Receipt (Optional)
                </div>
              </label>
              <div className="relative">
                <input
                  type="file"
                  name="file"
                  onChange={handleFileChange}
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-black focus:border-primary focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:border-primary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary file:text-white hover:file:bg-primary/90"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Supported formats: PDF, JPG, PNG (Max 5MB)
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200 dark:border-gray-600">
            <button
              type="button"
              onClick={handleCancel}
              className="px-6 py-3 rounded-lg border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-colors dark:border-gray-600 dark:text-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 dark:focus:ring-gray-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-3 rounded-lg bg-gradient-to-r from-primary to-primary/90 text-white font-medium hover:from-primary/90 hover:to-primary focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </>
              ) : (
                <>
                  <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  Submit Details
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
