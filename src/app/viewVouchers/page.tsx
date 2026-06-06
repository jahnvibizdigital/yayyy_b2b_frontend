"use client";
import React, { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { voucherService } from "@/services/voucherService";
import LoadingOverlay from "@/components/LoadingOverlay";
import { useRouter } from "next/navigation";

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

export default function ViewVouchers() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enablingVoucher, setEnablingVoucher] = useState<number | null>(null);
  const [isClientAdmin, setIsClientAdmin] = useState(false);
  const [isManager, setIsManager] = useState(false);
  const [isUser, setIsUser] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const activeRole = localStorage.getItem("activeRole");
    const sanitizedRole = activeRole?.replace(/^"|"$/g, '').trim();
    
    setIsClientAdmin(sanitizedRole === "CLIENT_ADMIN");
    setIsManager(sanitizedRole === "MANAGER");
    setIsUser(sanitizedRole === "USER");
    
    if (sanitizedRole) {
      fetchVouchers();
    }
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "activeRole") {
        const newRole = e.newValue?.replace(/^"|"$/g, '').trim();
        setIsClientAdmin(newRole === "CLIENT_ADMIN");
        setIsManager(newRole === "MANAGER");
        setIsUser(newRole === "USER");
        
        if (newRole) {
          fetchVouchers();
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const fetchVouchers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem("accessToken");
      if (!token) {
        setError("Authentication token not found. Please log in again.");
        return;
      }
      
      const data = await voucherService.getVouchers();
      setVouchers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch vouchers");
      console.error("Error fetching vouchers:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatType = (type: string) => {
    return type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  const formatStatus = (status: string) => {
    return status.charAt(0) + status.slice(1).toLowerCase();
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = "none";
  };

  const handleToggleVoucherStatus = async (
    voucherId: number,
    currentIsEnabled: boolean
  ) => {
    try {
      setEnablingVoucher(voucherId);
      const tenantId = localStorage.getItem("tenantId");

      if (!tenantId) {
        throw new Error("Tenant ID not found");
      }

      await voucherService.toggleVoucherStatus(
        voucherId,
        parseInt(tenantId),
        !currentIsEnabled
      );

      await fetchVouchers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to ${currentIsEnabled ? "disable" : "enable"} voucher`
      );
      console.error("Error toggling voucher status:", err);
    } finally {
      setEnablingVoucher(null);
    }
  };

  const handleViewVoucher = (voucherId: number) => {
    router.push(`/add-to-cart?voucherId=${voucherId}`);
  };

  const filteredVouchers = React.useMemo(() => {
    if (isClientAdmin || isManager || isUser) {
      return vouchers;
    }
    return vouchers.filter((voucher) => voucher.isEnabledForUser);
  }, [vouchers, isClientAdmin, isManager, isUser]);

  return (
    <>
      <Breadcrumb pageName="View Vouchers" />

      <div className="max-w-8xl mx-auto p-6 bg-white dark:bg-gray-900 min-h-screen">
        <div className="text-center mb-4">
          <div className="relative py-8">
            <h1 className="text-2xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-blue-600 dark:from-white dark:via-blue-200 dark:to-blue-200 bg-clip-text text-transparent mb-4">
              Exclusive Vouchers
            </h1>
            <div className="w-24 h-1 bg-gradient-to-r from-blue-500 to-blue-500 dark:from-blue-400 dark:to-blue-400 rounded-full mx-auto mb-4"></div>
            <p className="text-lg beige-500 dark:text-gray-300 max-w-2xl mx-auto">
              Discover amazing deals and unlock incredible savings with our
              curated collection
            </p>
          </div>
        </div>

        {loading && <LoadingOverlay message="Loading Vouchers..." />}

        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
            {filteredVouchers.map((voucher) => (
              <div
                key={voucher.id}
                onClick={() => {
                  if (!isClientAdmin && voucher.voucherLink && voucher.status === "ACTIVE") {
                    handleViewVoucher(voucher.id);
                  }
                }}
                className={`group bg-white dark:bg-gray-800 rounded-3xl shadow-lg overflow-hidden transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 border border-gray-100 dark:border-gray-700 ${
                  voucher.status !== "ACTIVE" ? "opacity-70 grayscale" : ""
                } ${!isClientAdmin && voucher.voucherLink && voucher.status === "ACTIVE" ? "cursor-pointer" : "cursor-default"}`}
              >
                <div className="relative h-56 overflow-hidden">
                  {voucher.imageUrl ? (
                    <img
                      src={voucher.imageUrl}
                      alt={voucher.brand}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={handleImageError}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 via-blue-500 to-blue-600 relative">
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                      <div className="text-center relative z-10">
                        <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 mx-auto group-hover:scale-110 transition-transform duration-300">
                          <div className="text-3xl font-bold text-white">
                            {voucher.brand.charAt(0)}
                          </div>
                        </div>
                        <div className="text-white text-lg font-semibold tracking-wide">
                          {voucher.brand}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="absolute top-4 right-4">
                    <span
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg backdrop-blur-sm ${
                        voucher.status === "ACTIVE"
                          ? "bg-green-500/90 text-white border border-green-400/30"
                          : "bg-red-500/90 text-white border border-red-400/30"
                      }`}
                    >
                      {formatStatus(voucher.status)}
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <div className="mb-5">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-300">
                      {voucher.brand}
                    </h3>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && filteredVouchers.length === 0 && (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-800 rounded-full mb-6">
              <svg
                className="w-12 h-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
              No Vouchers Available
            </h3>
            <p className="text-gray-600 dark:text-gray-300 text-lg">
              Check back soon for exciting new deals and offers!
            </p>
          </div>
        )}
      </div>
    </>
  );
}
