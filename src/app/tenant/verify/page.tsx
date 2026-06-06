"use client";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import LoadingOverlay from "@/components/LoadingOverlay";
import { API_BASE_URL } from "@/config/api";

interface OrgDetails {
  organizationCode: string;
  organizationName: string;
  ownerName: string;
  ownerEmail: string;
  activeUsers: number;
  totalRedeemedPoints: number | null;
  registrationUrl: string | null;
  industryType: string;
  billingAddress: string | null;
  businessRegistrationNumber: string | null;
  websiteUrl: string | null;
}

export default function TenantVerifyPage() {
  const searchParams = useSearchParams();
  const token = searchParams?.get("token");

  const [orgDetails, setOrgDetails] = useState<OrgDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  // Fetch organization details
  const fetchOrgDetails = async (verificationToken: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/tenants/verify?token=${verificationToken}`,
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error(
          `Failed to fetch organization details: ${response.statusText}`,
        );
      }

      const data = await response.json();
      setOrgDetails(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to fetch organization details",
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify organization
  const handleVerify = async () => {
    if (!token || !orgDetails) return;

    setVerifying(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/tenants/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          organizationName: orgDetails.organizationName,
          ownerName: orgDetails.ownerName,
          ownerEmail: orgDetails.ownerEmail,
        }),
      });

      if (!response.ok) {
        throw new Error(`Verification failed: ${response.statusText}`);
      }

      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  // Reject organization
  const handleReject = async () => {
    if (!token || !rejectionReason.trim()) return;

    setRejecting(true);
    setError(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/tenants/verify/reject`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            reason: rejectionReason.trim(),
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`Rejection failed: ${response.statusText}`);
      }

      setRejected(true);
      setShowRejectForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rejection failed");
    } finally {
      setRejecting(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOrgDetails(token);
    } else {
      setError("Verification token is missing from the URL");
    }
  }, [token]);

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 dark:bg-gray-900 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8">
          <div className="rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card">
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                <svg
                  className="h-8 w-8 text-red-600 dark:text-red-400"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                  />
                </svg>
              </div>
              <h2 className="mb-2 text-xl font-semibold text-dark dark:text-white">
                Invalid Verification Link
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                The verification token is missing from the URL. Please check
                your email and click the correct verification link.
              </p>

              <div className="mx-auto mb-2 mt-4 w-32 border-t border-stroke dark:border-white/20"></div>
              <div className="mt-2 flex animate-fade-in items-center justify-center space-x-2">
                <span className="text-sm font-medium tracking-wide text-gray-600 dark:text-white/70">
                  Powered by
                </span>
                <span className="relative px-2 text-lg font-bold tracking-wide text-gray-900 dark:text-white">
                  <span className="rounded bg-gray-100 px-1 dark:bg-white/10">
                    Paramotor
                  </span>
                  <span className="absolute -bottom-1 left-0 block h-1 w-full rounded-full bg-red-500"></span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-12 dark:bg-gray-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card">
          {loading && (
            <LoadingOverlay message="Loading organization details..." />
          )}

          {error && (
            <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              <div className="flex items-center gap-2">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0zm-9 3.75h.008v.008H12v-.008z"
                  />
                </svg>
                {error}
              </div>
            </div>
          )}

          {verified ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
                <svg
                  className="h-8 w-8 text-green-600 dark:text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h2 className="mb-2 text-xl font-semibold text-dark dark:text-white">
                Thank You for Verification!
              </h2>
              <p className="mb-4 text-gray-600 dark:text-gray-400">
                Your organization details were submitted successfully, you’ll
                receive an email with further instructions, including temporary
                credentials.{" "}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500">
                Please check your email regularly for updates.
              </p>

              <div className="mx-auto mb-2 mt-8 w-32 border-t border-stroke dark:border-white/20"></div>
              <div className="mt-2 flex animate-fade-in items-center justify-center space-x-2">
                <span className="text-sm font-medium tracking-wide text-gray-600 dark:text-white/70">
                  Powered by
                </span>
                <span className="relative px-2 text-lg font-bold tracking-wide text-gray-900 dark:text-white">
                  <span className="rounded bg-gray-100 px-1 dark:bg-white/10">
                    Paramotor
                  </span>
                  <span className="absolute -bottom-1 left-0 block h-1 w-full rounded-full bg-red-500"></span>
                </span>
              </div>
            </div>
          ) : rejected ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
                <svg
                  className="h-8 w-8 text-red-600 dark:text-red-400"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </div>
              <h2 className="mb-2 text-xl font-semibold text-dark dark:text-white">
                Organization Rejected
              </h2>
              <p className="mb-4 text-gray-600 dark:text-gray-400">
                The organization verification has been rejected successfully.
                The organization owner will be notified via email.
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500">
                Rejection reason: {rejectionReason}
              </p>

              <div className="mx-auto mb-2 mt-8 w-32 border-t border-stroke dark:border-white/20"></div>
              <div className="mt-2 flex animate-fade-in items-center justify-center space-x-2">
                <span className="text-sm font-medium tracking-wide text-gray-600 dark:text-white/70">
                  Powered by
                </span>
                <span className="relative px-2 text-lg font-bold tracking-wide text-gray-900 dark:text-white">
                  <span className="rounded bg-gray-100 px-1 dark:bg-white/10">
                    Paramotor
                  </span>
                  <span className="absolute -bottom-1 left-0 block h-1 w-full rounded-full bg-red-500"></span>
                </span>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8 text-center">
                <h1 className="mb-2 text-3xl font-bold text-dark dark:text-white">
                  Verify Organization
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  Complete your organization verification to get started
                </p>
              </div>

              {orgDetails && (
                <div className="space-y-6">
                  <div className="rounded-lg border border-stroke bg-gray-50 p-6 dark:border-gray-700 dark:bg-gray-800/50">
                    <h3 className="mb-4 text-lg font-semibold text-dark dark:text-white">
                      Organization Details
                    </h3>
                    <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                      Please review the organization details below. These
                      details cannot be modified during verification.
                    </p>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Organization Code
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.organizationCode || "N/A"}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Organization Name
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.organizationName || "N/A"}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Owner / Authorised Signatory
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.ownerName || "N/A"}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Owner Email
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.ownerEmail || "N/A"}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Industry Type
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.industryType}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Billing Address
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.billingAddress ?? "N/A"}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Business Registration Number
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.businessRegistrationNumber ?? "N/A"}
                        </div>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                          Website URL
                        </label>
                        <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                          {orgDetails.websiteUrl ?? "N/A"}
                        </div>
                      </div>

                      {orgDetails.registrationUrl && (
                        <div className="md:col-span-2">
                          <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
                            Registration URL
                          </label>
                          <div className="rounded-lg border border-stroke bg-white px-4 py-2.5 text-body-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300">
                            {orgDetails.registrationUrl}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {showRejectForm && (
                    <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-700 dark:bg-red-900/20">
                      <h4 className="mb-3 text-lg font-semibold text-red-800 dark:text-red-400">
                        Reject Organization
                      </h4>
                      <label className="mb-2 block text-sm font-medium text-red-700 dark:text-red-300">
                        Rejection Reason (Required)
                      </label>
                      <textarea
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Please provide a reason for rejection..."
                        className="w-full rounded-lg border border-red-300 px-4 py-3 text-sm focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 dark:border-red-600 dark:bg-red-900/10 dark:text-white"
                        rows={3}
                      />
                      <div className="mt-4 flex gap-3">
                        <button
                          onClick={handleReject}
                          disabled={!rejectionReason.trim() || rejecting}
                          className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-red-700 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {rejecting ? (
                            <>
                              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                              Rejecting...
                            </>
                          ) : (
                            <>
                              <svg
                                className="h-4 w-4"
                                fill="none"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                              Confirm Reject
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setShowRejectForm(false);
                            setRejectionReason("");
                          }}
                          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-all duration-200 hover:bg-gray-50 focus:ring-2 focus:ring-gray-500/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-center gap-4 pt-4">
                    <button
                      onClick={handleVerify}
                      disabled={verifying || !orgDetails || showRejectForm}
                      className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-3 font-medium text-white shadow-sm transition-all duration-200 hover:bg-primary/90 focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {verifying ? (
                        <>
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                          Verifying...
                        </>
                      ) : (
                        <>
                          <svg
                            className="h-5 w-5"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <path
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          Verify Organization
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => setShowRejectForm(true)}
                      disabled={verifying || !orgDetails || showRejectForm}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-8 py-3 font-medium text-red-600 shadow-sm transition-all duration-200 hover:bg-red-50 focus:ring-2 focus:ring-red-500/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-700 dark:bg-gray-800 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                        <path
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                      Reject Organization
                    </button>
                  </div>

                  <div className="text-center">
                    <div className="mx-auto mb-2 mt-8 w-32 border-t border-stroke dark:border-white/20"></div>
                    <div className="mt-2 flex animate-fade-in items-center justify-center space-x-2">
                      <span className="text-sm font-medium tracking-wide text-gray-600 dark:text-white/70">
                        Powered by
                      </span>
                      <span className="relative px-2 text-lg font-bold tracking-wide text-gray-900 dark:text-white">
                        <span className="rounded bg-gray-100 px-1 dark:bg-white/10">
                          Paramotor
                        </span>
                        <span className="absolute -bottom-1 left-0 block h-1 w-full rounded-full bg-red-500"></span>
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
