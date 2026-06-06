"use client";
import React, { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import TransactionSubmissionForm from "@/app/load-money/TransactionSubmissionForm";
import { fetchVirtualAccountDetails, submitTransactionDetails } from "@/lib/balanceApi";
import TransactionHistoryPage from "./TransactionHistory";

interface AccountDetails {
  accountName?: string;
  currentBalance?: number;
  organizationCode?: string;
  pdtBankAccountDetails?: string;
}

export default function Page() {
  const [accountDetails, setAccountDetails] = useState<AccountDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  useEffect(() => {
    const fetchAccountDetails = async () => {
      try {
        setLoading(true);

        const tenantId = localStorage.getItem("tenantId");
        const data = await fetchVirtualAccountDetails(tenantId || "");

        setAccountDetails(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An unknown error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchAccountDetails();
  }, []);

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const handleTransactionSubmit = async (formData: any) => {
    // Custom submission logic using balanceApi
    const result = await submitTransactionDetails(formData);
    setHistoryRefreshKey((k) => k + 1); // trigger history refresh
    return result;
  };

  return (
    <>
      <Breadcrumb pageName="Load Points" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 p-6">
        {/* Instructions Panel */}
        <div className="rounded-lg bg-boxdark p-8 shadow-lg border border-strokedark">
          <div className="flex items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Load your Paramotor Account Balance
            </h2>
          </div>

          <div className="bg-blue-900/30 border border-blue-800 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <svg
                className="h-5 w-5 text-blue-400 mt-0.5 mr-3 flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-sm text-blue-600 dark:text-blue-300">
                To load your Paramotor account for the first time, transfer money
                via NEFT/RTGS. Follow the steps below:
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-start space-x-4 p-4 rounded-lg bg-boxdark-2 border border-strokedark shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-green-500 to-green-600 text-white font-bold shadow-md">
                1
              </div>
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <svg
                    className="h-5 w-5 text-green-400 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M18 9v3m0 0v-3m0 3h3m-3 0h-3m-3-6L7.5 4.5 6 3m0 0L4.5 4.5M6 3v3.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Add Beneficiary
                  </h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Add Paramotor as a new beneficiary in your current account using
                  the information provided on the right.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 p-4 rounded-lg bg-boxdark-2 border border-strokedark shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold shadow-md">
                2
              </div>
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  <svg
                    className="h-5 w-5 text-blue-400 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                    />
                  </svg>
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Transfer Funds
                  </h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Transfer funds from your current account to Paramotor account via
                  NEFT/RTGS.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Account Details Panel */}
        <div className="rounded-lg bg-boxdark p-8 shadow-lg border border-strokedark">
          <div className="flex items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Paramotor Account Details
            </h2>
          </div>

          <div className="bg-beige-900/30 border border-yellow-800 rounded-lg p-4 mb-6">
            <div className="flex items-start">
              <p className="text-sm text-black-700 dark:text-yellow-300 font-medium">
                Note: NEFT & RTGS supported. IMPS not supported.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent mb-4"></div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Loading account details...
              </p>
            </div>
          ) : error ? (
            <div className="bg-red-900/30 border border-red-800 rounded-lg p-4">
              <div className="flex items-start">
                <svg
                  className="h-5 w-5 text-red-400 mt-0.5 mr-3 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <h3 className="text-sm font-medium text-red-600 dark:text-red-400">
                    Error loading account details
                  </h3>
                  <p className="text-sm text-red-500 dark:text-red-300 mt-1">
                    {error}
                  </p>
                </div>
              </div>
            </div>
          ) : accountDetails ? (
            <div className="space-y-4">
              {accountDetails.accountName && (
                <div className="bg-boxdark-2 rounded-lg p-4 border border-strokedark">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <svg
                          className="h-4 w-4 text-gray-400 mr-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          Account Name
                        </label>
                      </div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {accountDetails.accountName}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        copyToClipboard(accountDetails.accountName!, "accountName")
                      }
                      className="ml-2 p-2 text-gray-400 hover:text-primary transition-colors rounded-lg hover:bg-gray-700"
                    >
                      {copiedField === "accountName" ? (
                        <svg
                          className="h-4 w-4 text-green-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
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
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {accountDetails.organizationCode && (
                <div className="bg-boxdark-2 rounded-lg p-4 border border-strokedark">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <svg
                          className="h-4 w-4 text-gray-400 mr-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                          />
                        </svg>
                        <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          Organization Code
                        </label>
                      </div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white font-mono">
                        {accountDetails.organizationCode}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        copyToClipboard(
                          accountDetails.organizationCode!,
                          "organizationCode"
                        )
                      }
                      className="ml-2 p-2 text-gray-400 hover:text-primary transition-colors rounded-lg hover:bg-gray-700"
                    >
                      {copiedField === "organizationCode" ? (
                        <svg
                          className="h-4 w-4 text-green-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      ) : (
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
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {accountDetails.pdtBankAccountDetails && (() => {
                // Parse bank account details
                const details = accountDetails.pdtBankAccountDetails;
                const bankNameMatch = details?.match?.(/^([^,]+)/);
                const accountNoMatch = details?.match?.(/A\/C No:\s*(\d+)/);
                const ifscMatch = details?.match?.(/IFSC:\s*([A-Z0-9]+)/);
                
                const bankName = bankNameMatch ? bankNameMatch[1].trim() : '';
                const accountNo = accountNoMatch ? accountNoMatch[1] : '';
                const ifscCode = ifscMatch ? ifscMatch[1] : '';

                return (
                  <>
                    {bankName && (
                      <div className="bg-boxdark-2 rounded-lg p-4 border border-strokedark">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-1">
                              <svg
                                className="h-4 w-4 text-gray-400 mr-2"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                />
                              </svg>
                              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                Bank Name
                              </label>
                            </div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">
                              {bankName}
                            </p>
                          </div>
                          <button
                            onClick={() => copyToClipboard(bankName, "bankName")}
                            className="ml-2 p-2 text-gray-400 hover:text-primary transition-colors rounded-lg hover:bg-gray-700"
                          >
                            {copiedField === "bankName" ? (
                              <svg
                                className="h-4 w-4 text-green-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            ) : (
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
                                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {accountNo && (
                      <div className="bg-boxdark-2 rounded-lg p-4 border border-strokedark">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-1">
                              <svg
                                className="h-4 w-4 text-gray-400 mr-2"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14"
                                />
                              </svg>
                              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                Account Number
                              </label>
                            </div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white font-mono">
                              {accountNo}
                            </p>
                          </div>
                          <button
                            onClick={() => copyToClipboard(accountNo, "accountNo")}
                            className="ml-2 p-2 text-gray-400 hover:text-primary transition-colors rounded-lg hover:bg-gray-700"
                          >
                            {copiedField === "accountNo" ? (
                              <svg
                                className="h-4 w-4 text-green-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            ) : (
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
                                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {ifscCode && (
                      <div className="bg-boxdark-2 rounded-lg p-4 border border-strokedark">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-1">
                              <svg
                                className="h-4 w-4 text-gray-400 mr-2"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                />
                              </svg>
                              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                IFSC Code
                              </label>
                            </div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white font-mono">
                              {ifscCode}
                            </p>
                          </div>
                          <button
                            onClick={() => copyToClipboard(ifscCode, "ifscCode")}
                            className="ml-2 p-2 text-gray-400 hover:text-primary transition-colors rounded-lg hover:bg-gray-700"
                          >
                            {copiedField === "ifscCode" ? (
                              <svg
                                className="h-4 w-4 text-green-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            ) : (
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
                                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          ) : null}
        </div>
      </div>

      <TransactionSubmissionForm onSubmit={handleTransactionSubmit} />
      <TransactionHistoryPage refreshKey={historyRefreshKey} />
    </>
  );
}
