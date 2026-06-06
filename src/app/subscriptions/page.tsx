"use client";

import LoadingOverlay from "@/components/LoadingOverlay";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Pagination from "@/components/ui/pagination";
import { API_BASE_URL } from "@/config/api";
import { useState, useEffect } from "react";
import axios, { AxiosError } from "axios";
import {
  SubscriptionUsage,
  fetchSubscriptionUsage,
  searchSubscriptionUsage,
} from "@/lib/subscriptionApi";

export default function UsersDashboard() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [status, setStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE" | "DELETED">("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const itemsPerPage = 10;

  useEffect(() => {
    const today = new Date();
    const oneMonthAgo = new Date(today);
    oneMonthAgo.setMonth(today.getMonth() - 1);

    setToDate(today.toISOString().split("T")[0]);
    setFromDate(oneMonthAgo.toISOString().split("T")[0]);
  }, []);

  useEffect(() => {
    if (fromDate && toDate) {
      fetchSubscriptions();
    }
  }, [currentPage, status, fromDate, toDate]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("accessToken");
      const tenantId = localStorage.getItem("tenantId");

      if (!tenantId) {
        throw new Error("Tenant ID not found");
      }

      const params = {
        tenantId,
        fromDate,
        toDate,
        page: currentPage - 1,
        size: itemsPerPage,
        status: (status === "ALL" ? "" : status) as "" | "ACTIVE" | "INACTIVE" | "DELETED",
        token: token || "",
        query: searchQuery,
      };

      const data = searchQuery 
        ? await searchSubscriptionUsage(params)
        : await fetchSubscriptionUsage(params);

      setSubscriptions(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const axiosError = err as AxiosError<{ message?: string; error?: string }>;
        const errorMessage =
          axiosError.response?.data?.message ||
          axiosError.response?.data?.error ||
          axiosError.message ||
          "Failed to fetch subscription usage";
        setError(errorMessage);
      } else {
        setError(err instanceof Error ? err.message : "An error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-100 text-green-800";
      case "INACTIVE":
        return "bg-yellow-100 text-yellow-800";
      case "DELETED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchSubscriptions();
  };

  if (loading) {
    return <LoadingOverlay />;
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center text-red-500">
          <h2 className="mb-2 text-2xl font-bold">Error</h2>
          <p>{error}</p>
          <button
            onClick={fetchSubscriptions}
            className="mt-4 rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto min-h-screen bg-white px-4 py-8 dark:bg-gray-900">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-white">
          Subscription Usage
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          View and manage user subscription usage history
        </p>
      </div>

      <div className="mb-6 rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Search Name/Email
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter name or email"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as "ALL" | "ACTIVE" | "INACTIVE" | "DELETED")}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              <option value="ALL">All</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="DELETED">Deleted</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={handleSearch}
              className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              Search
            </button>
          </div>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-2xl border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-600 dark:bg-gray-700">
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
            User Usage Records
          </h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Total: {totalElements} records
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Activation Date</TableHead>
              <TableHead>Deactivation Date</TableHead>
              <TableHead>Active Days</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {subscriptions.map((subscription, index) => (
              <TableRow key={`${subscription.userId}-${index}`}>
                <TableCell className="font-medium">#{subscription.userId}</TableCell>
                <TableCell className="font-medium">
                  {subscription.userName}
                </TableCell>
                <TableCell className="text-sm text-gray-600 dark:text-gray-400">
                  {subscription.email}
                </TableCell>
                <TableCell>
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusBadge(subscription.userStatus)}`}
                  >
                    {subscription.userStatus}
                  </span>
                </TableCell>
                <TableCell>{formatDate(subscription.activationDate)}</TableCell>
                <TableCell>
                  {subscription.deactivationDate ? (
                    formatDate(subscription.deactivationDate)
                  ) : (
                    <span className="text-gray-500 dark:text-gray-400">Active</span>
                  )}
                </TableCell>
                <TableCell className="font-medium text-blue-600">
                  {subscription.activeDaysInWindow} {subscription.activeDaysInWindow === 1 ? 'day' : 'days'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {subscriptions.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-lg text-gray-500 dark:text-gray-400">
              No subscription usage found for the selected period
            </p>
          </div>
        )}

        {subscriptions.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalElements}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            showInfo={true}
          />
        )}
      </div>
    </div>
  );
}
