"use client";
import React, { useState, useEffect, useMemo } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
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
import { fetchAllUsers, fetchUsers } from "@/lib/usersApi";
import { getBudgetHistoryByManagerId, BudgetHistoryItem } from "@/lib/budgetApis";
import { User } from "@/types/user";
import ExportModal from "./ExportModal";

interface BudgetAllocationData {
  managerId: number;
  amount: number;
  comment: string;
}

export default function Page() {
  const [formData, setFormData] = useState<BudgetAllocationData>({
    managerId: 0,
    amount: 0,
    comment: "",
  });
  const [managers, setManagers] = useState<User[]>([]);
  const [loadingManagers, setLoadingManagers] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [budgetHistory, setBudgetHistory] = useState<BudgetHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    const oneMonthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    return oneMonthAgo.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  useEffect(() => {
    const loadManagers = async () => {
      try {
        const token = localStorage.getItem("accessToken") || "";
        const response: any = await fetchAllUsers();
        // Handle paginated response - extract users from content array
        const users = Array.isArray(response) ? response : response?.content || [];
        const managerUsers = Array.isArray(users)
          ? users.filter((user: any) => user?.roles?.includes("MANAGER"))
          : [];
        setManagers(managerUsers);
      } catch (error) {
        console.error("Failed to fetch managers:", error);
        setMessage({ type: "error", text: "Failed to load managers" });
      } finally {
        setLoadingManagers(false);
      }
    };

    loadManagers();
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    
    // Prevent decimal values for amount field
    if (name === "amount") {
      // Only allow empty string or valid integers
      if (value === "" || /^\d+$/.test(value)) {
        setFormData((prev) => ({
          ...prev,
          [name]: value === "" ? 0 : parseInt(value, 10),
        }));
      }
      return;
    }
    
    setFormData((prev) => ({
      ...prev,
      [name]: name === "managerId" ? Number(value) : value,
    }));
  };

  const allocateBudget = async (data: BudgetAllocationData) => {
    const baseUrl = API_BASE_URL;
    const token = localStorage.getItem("accessToken") || "";

    const response = await fetch(`${baseUrl}/api/v1/budget/allocate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Failed to allocate budget: ${response.statusText}`);
    }

    return response.json();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await allocateBudget(formData);
      setMessage({
        type: "success",
        text: "Budget allocate request sent successfully!",
      });
      
      // Refresh budget history if the allocated manager is currently selected
      if (selectedManagerId === formData.managerId) {
        await fetchBudgetHistory(selectedManagerId);
      }
      
      setFormData({ managerId: 0, amount: 0, comment: "" });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error ? error.message : "Failed to allocate budget",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchBudgetHistory = async (managerId: number) => {
    if (managerId === 0) {
      setBudgetHistory([]);
      return;
    }

    setLoadingHistory(true);
    try {
      const response = await getBudgetHistoryByManagerId(managerId, 0, 100);
      setBudgetHistory(response.content);
    } catch (error) {
      console.error("Failed to fetch budget history:", error);
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to fetch budget history",
      });
      setBudgetHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleManagerSelect = async (
    e: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const managerId = Number(e.target.value);
    setSelectedManagerId(managerId);
    setCurrentPage(1);

    await fetchBudgetHistory(managerId);
  };

  // Pagination logic
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return budgetHistory.slice(startIndex, endIndex);
  }, [budgetHistory, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(budgetHistory.length / itemsPerPage);

  // Reset to first page when budget history changes
  useEffect(() => {
    setCurrentPage(1);
  }, [budgetHistory]);

  return (
    <>
      <Breadcrumb pageName="Budget Allocation" />

      <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-2">
        {/* Instructions Panel */}
        <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
          <div className="mb-6 flex items-center">
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Budget Allocation Guidelines
            </h2>
          </div>

          <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-900/30">
            <div className="flex items-start">
              <svg
                className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-300"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-sm text-blue-800 dark:text-blue-200">
                Allocate budget to managers for team expenses, project costs,
                and operational needs. Ensure proper justification for all
                allocations.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-start space-x-4 rounded-lg border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-green-500 to-green-600 font-bold text-white shadow-md">
                1
              </div>
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <svg
                    className="mr-2 h-5 w-5 text-green-600 dark:text-green-300"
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
                  <h3 className="font-semibold text-black dark:text-white">
                    Verify Manager ID
                  </h3>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-200">
                  Ensure the manager ID is valid and corresponds to an active
                  manager in your organization.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 rounded-lg border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600 font-bold text-white shadow-md">
                2
              </div>
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <h3 className="font-semibold text-black dark:text-white">
                    Set Appropriate Amount
                  </h3>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-200">
                  Consider team size, project requirements, and budget
                  constraints when setting the allocation amount.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 rounded-lg border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600 font-bold text-white shadow-md">
                3
              </div>
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <svg
                    className="mr-2 h-5 w-5 text-blue-600 dark:text-blue-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                  <h3 className="font-semibold text-black dark:text-white">
                    Provide Clear Comment
                  </h3>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-200">
                  Include detailed justification for the allocation, including
                  purpose and expected outcomes.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Allocation Form Panel */}
        <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
          <div className="mb-6 flex items-center">
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Allocate Budget to Manager
            </h2>
          </div>

          <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-700 dark:bg-yellow-900/30">
            <div className="flex items-start">
              <svg
                className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-yellow-600 dark:text-yellow-300"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Note: All budget allocations are subject to approval and audit
                trails.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {message && (
              <div
                className={`rounded-lg p-4 text-sm ${
                  message.type === "success"
                    ? "border border-green-200 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-900/30 dark:text-green-200"
                    : "border border-red-200 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-900/30 dark:text-red-200"
                }`}
              >
                <div className="flex items-start">
                  <svg
                    className={`mr-3 mt-0.5 h-5 w-5 flex-shrink-0 ${
                      message.type === "success"
                        ? "text-green-600 dark:text-green-300"
                        : "text-red-600 dark:text-red-300"
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d={
                        message.type === "success"
                          ? "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          : "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      }
                      clipRule="evenodd"
                    />
                  </svg>
                  {message.text}
                </div>
              </div>
            )}

            <div className="relative rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Select Manager
              </label>
              {loadingManagers ? (
                <div className="flex items-center">
                  <svg
                    className="mr-2 h-4 w-4 animate-spin text-gray-500 dark:text-gray-300"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span className="text-sm text-gray-500 dark:text-gray-300">
                    Loading managers...
                  </span>
                </div>
              ) : (
                <select
                  name="managerId"
                  value={formData.managerId}
                  onChange={handleInputChange}
                  required
                  className="w-full cursor-pointer appearance-none bg-transparent text-sm font-semibold text-black outline-none dark:text-white"
                >
                  <option
                    value={0}
                    disabled
                    className="bg-white text-black dark:bg-gray-800 dark:text-white"
                  >
                    Select a manager
                  </option>
                  {managers.map((manager) => (
                    <option
                      key={manager.id}
                      value={manager.id}
                      className="bg-white text-black dark:bg-gray-800 dark:text-white"
                    >
                      {manager.firstName} {manager.lastName} ({manager.email})
                    </option>
                  ))}
                </select>
              )}
              <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 transform">
                <svg
                  className="h-4 w-4 text-gray-400 dark:text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </div>

            <div className="rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Reward Points
              </label>
              <div className="flex items-center">
                <span className="mr-2 text-sm font-semibold text-black dark:text-white">
                  💎
                </span>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount || ""}
                  onChange={handleInputChange}
                  onKeyDown={(e) => {
                    // Prevent decimal point, 'e', 'E', '+', '-' keys
                    if (e.key === '.' || e.key === ',' || e.key === 'e' || e.key === 'E' || e.key === '+' || e.key === '-') {
                      e.preventDefault();
                    }
                  }}
                  required
                  min="0"
                  step="1"
                  placeholder="0"
                  className="w-full bg-transparent text-sm font-semibold text-black outline-none placeholder:text-gray-400 dark:text-white dark:placeholder:text-gray-500"
                />
              </div>
            </div>

            <div className="rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Comment
              </label>
              <label className="flex justify-between items-center text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Reason for Budget Allocation
                <span className="text-xs text-gray-400 ml-2">{formData.comment.length}/255</span>
              </label>
              <textarea
                name="comment"
                value={formData.comment}
                onChange={handleInputChange}
                required
                rows={4}
                maxLength={255}
                placeholder="Enter reason for budget allocation..."
                className="w-full resize-none bg-transparent text-sm font-semibold text-black outline-none placeholder:text-gray-400 dark:text-white dark:placeholder:text-gray-500"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-gradient-to-r from-primary to-primary/80 px-6 py-3 font-medium text-white shadow-lg transition-all duration-200 hover:from-primary/90 hover:to-primary/70 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="-ml-1 mr-3 h-5 w-5 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                "Allocate Budget"
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Budget History Section */}
      <div className="mt-8 p-6">
        <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center">
              <div className="mr-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600">
                <svg
                  className="h-6 w-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-black dark:text-white">
                Budget Allocation History
              </h2>
            </div>

            <div className="min-w-64 rounded-lg border border-gray-100 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Select Manager to View History
              </label>
              {loadingManagers ? (
                <div className="flex items-center">
                  <svg
                    className="mr-2 h-4 w-4 animate-spin text-gray-500 dark:text-gray-300"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span className="text-sm text-gray-500 dark:text-gray-300">
                    Loading...
                  </span>
                </div>
              ) : (
                <select
                  value={selectedManagerId}
                  onChange={handleManagerSelect}
                  className="w-full cursor-pointer appearance-none bg-transparent text-sm font-semibold text-black outline-none dark:text-white"
                >
                  <option
                    value={0}
                    className="bg-white text-black dark:bg-gray-800 dark:text-white"
                  >
                    Select a manager
                  </option>
                  {managers.map((manager) => (
                    <option
                      key={manager.id}
                      value={manager.id}
                      className="bg-white text-black dark:bg-gray-800 dark:text-white"
                    >
                      {manager.firstName} {manager.lastName} ({manager.email})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Export controls: only show when a manager is selected */}
          {selectedManagerId !== 0 && !loadingHistory && budgetHistory.length > 0 && (
            <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    max={endDate}
                    onChange={e => {
                      const newStart = e.target.value;
                      setStartDate(newStart);
                      if (newStart > endDate) setEndDate(newStart);
                    }}
                    className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={e => {
                      const newEnd = e.target.value;
                      setEndDate(newEnd);
                      if (newEnd < startDate) setStartDate(newEnd);
                    }}
                    className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">Refresh</label>
                  <button
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-blue-700 focus:ring-2 focus:ring-blue-600/20"
                    onClick={() => fetchBudgetHistory(selectedManagerId)}
                    type="button"
                    disabled={loadingHistory}
                  >
                    <svg
                      width="16"
                      height="16"
                      fill="none"
                      viewBox="0 0 24 24"
                      className={loadingHistory ? "animate-spin" : ""}
                    >
                      <path
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    Refresh
                  </button>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">Export</label>
                  <button
                    className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-green-700 focus:ring-2 focus:ring-green-600/20"
                    onClick={() => setIsExportModalOpen(true)}
                    type="button"
                  >
                    <svg width="16" height="16" fill="none" viewBox="0 0 24 24">
                      <path
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"
                      />
                    </svg>
                    Export
                  </button>
                </div>
              </div>
              <ExportModal
                isOpen={isExportModalOpen}
                onClose={() => {
                  setIsExportModalOpen(false);
                  setExportError(null);
                }}
                startDate={startDate}
                endDate={endDate}
                managerId={selectedManagerId ? String(selectedManagerId) : ""}
                onError={setExportError}
              />
              {exportError && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
                  {exportError}
                </div>
              )}
            </div>
          )}

          {selectedManagerId === 0 ? (
            <div className="py-12 text-center">
              <svg
                className="mx-auto mb-4 h-16 w-16 text-gray-400 dark:text-gray-500"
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
              <h3 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">
                Select a Manager
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Choose a manager from the dropdown to view their budget
                allocation history.
              </p>
            </div>
          ) : loadingHistory ? (
            <div className="flex items-center justify-center py-12">
              <svg
                className="mr-3 h-8 w-8 animate-spin text-primary"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span className="text-lg text-gray-600 dark:text-gray-300">
                Loading budget history...
              </span>
            </div>
          ) : budgetHistory.length === 0 ? (
            <div className="py-12 text-center">
              <svg
                className="mx-auto mb-4 h-16 w-16 text-gray-400 dark:text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <h3 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">
                No History Found
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                No budget allocation history found for this manager.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                      <TableHead className="h-12 px-6 text-left font-semibold text-dark dark:text-white">
                        Date & Time
                      </TableHead>
                      <TableHead className="h-12 px-6 text-left font-semibold text-dark dark:text-white">
                        Reward Points
                      </TableHead>
                      <TableHead className="h-12 px-6 text-left font-semibold text-dark dark:text-white">
                        Comment
                      </TableHead>
                      <TableHead className="h-12 px-6 text-center font-semibold text-dark dark:text-white">
                        Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedData.map((item, index) => (
                      <TableRow
                        key={item.id || index}
                        className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                      >
                        <TableCell className="h-14 px-6 text-sm text-gray-900 dark:text-white">
                          {new Date(item.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            },
                          )}
                        </TableCell>
                        <TableCell className="h-14 px-6">
                          <span className="text-lg font-semibold text-green-600 dark:text-green-300">
                            💎
                            {item.amount.toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell className="h-14 max-w-xs px-6 text-sm text-gray-900 dark:text-white">
                          <div className="truncate" title={item.comment}>
                            {item.comment}
                          </div>
                        </TableCell>
                        <TableCell className="h-14 px-6 text-center">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              item.status === "approved" ||
                              item.status === "completed"
                                ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                                : item.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300"
                                  : item.status === "rejected"
                                    ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
                                    : "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
                            }`}
                          >
                            {item.status || "Allocated"}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Component */}
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={budgetHistory.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                showInfo={true}
                maxVisiblePages={5}
              />

              <div className="rounded-b-lg border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-600 dark:bg-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-700 dark:text-gray-200">
                      Total Records: {budgetHistory.length}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-700 dark:text-gray-200">
                      Total Points:
                    </span>
                    <span className="text-lg font-semibold text-green-600 dark:text-green-300">
                    💎
                      {budgetHistory
                        .reduce((sum, item) => sum + item.amount, 0)
                        .toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Export Section removed, now integrated above table in history section */}
    </>
  );
}
