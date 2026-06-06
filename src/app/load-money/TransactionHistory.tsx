"use client";
import React, { useState, useEffect } from "react";
import Papa from 'papaparse';
import axios from 'axios';
import ExportModal from './ExportModal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { fetchTransactionHistory } from "@/lib/balanceApi";
import LoadingOverlay from "@/components/LoadingOverlay";
import Pagination from "@/components/ui/pagination";
import ColumnFilter from "@/components/ui/ColumnFilter";
import { API_BASE_URL } from "@/config/api";

interface TransactionHistoryItem {
  id: string | number;
  userId?: number;
  amount: number;
  transactionType: string;
  transactionNumber: string;
  status: string;
  createdAt: string;
  fileUrl?: string | null;
  tenantId?: number;
  waitingForClientAdminApproval?: boolean;
  waitingForSuperAdminApproval?: boolean;
}

interface PaginatedResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: TransactionHistoryItem[];
}

interface TransactionHistoryPageProps {
  refreshKey?: number;
}

export default function TransactionHistoryPage({ refreshKey }: TransactionHistoryPageProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [transactions, setTransactions] = useState<TransactionHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  
  // Date filter states
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Column visibility state
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({
    transactionNumber: true,
    amount: true,
    transactionType: true,
    status: true,
    date: true,
  });

  // Column definitions for ColumnFilter component
  const columns = [
    { key: "transactionNumber", label: "Transaction Number" },
    { key: "amount", label: "Amount" },
    { key: "transactionType", label: "Transaction Type" },
    { key: "status", label: "Status" },
    { key: "date", label: "Date" },
  ];

  // Toggle column visibility
  const toggleColumnVisibility = (columnKey: string) => {
    setColumnVisibility(prev => ({
      ...prev,
      [columnKey]: !prev[columnKey]
    }));
  };

  // Get tenantId from localStorage or your auth context
  const tenantId = localStorage.getItem("tenantId") || ""; // Adjust based on your implementation
  const currentUserId = localStorage.getItem("userId") || ""; // Get current user ID

  // Status configuration
  const statusConfig = {
    SUBMITTED: {
      label: "Submitted",
      color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
    },
    PENDING: {
      label: "Pending",
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
    },
    LOADED: {
      label: "Approved",
      color: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
    },
    APPROVED: {
      label: "Approved",
      color: "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
    },
    REJECTED: {
      label: "Rejected",
      color: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
    },
    FAILED: {
      label: "Failed",
      color: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
    },
    PROCESSING: {
      label: "Processing",
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
    },
  };

  // Helper function to normalize status
  const getNormalizedStatus = (status: string) => {
    return status === "LOADED" ? "APPROVED" : status;
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  // Format amount with currency
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Fetch transaction history
  useEffect(() => {
    setLoading(true);
    setError(null);
    // Convert to 0-based page index for API (API expects page 0, 1, 2...)
    const pageIndex = currentPage - 1;
    fetchTransactionHistory(tenantId, pageIndex, itemsPerPage)
      .then((data: PaginatedResponse) => {
        setTransactions(data.content || []);
        setTotalPages(data.totalPages || 1);
        setTotalElements(data.totalElements || 0);
      })
      .catch((err) => {
        setError(`Failed to fetch transaction history: ${err.message}`);
        setTransactions([]);
        setTotalPages(1);
        setTotalElements(0);
      })
      .finally(() => setLoading(false));
  }, [tenantId, currentPage, itemsPerPage, refreshKey]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  // Approve or reject transaction
  const handleTransactionAction = async (
    loadMoneyRequestId: string | number,
    action: "APPROVED" | "REJECT",
    comment?: string
  ) => {
    
    try {
      setActionLoading(loadMoneyRequestId);
      
      await axios.post(
        `${API_BASE_URL}/api/v1/load-money/${loadMoneyRequestId}/approve`,
        {
          action,
          comment: comment || (action === "APPROVED" ? "Criterias are met" : "Request rejected")
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "application/json"
          }
        }
      );

      // Refresh transaction list after action
      const pageIndex = currentPage - 1;
      const updatedData: PaginatedResponse = await fetchTransactionHistory(tenantId, pageIndex, itemsPerPage);
      setTransactions(updatedData.content || []);
      setTotalPages(updatedData.totalPages || 1);
      setTotalElements(updatedData.totalElements || 0);
      
      // Show success toast
      showToast(
        `Transaction ${action.toLowerCase()} successfully`,
        'success'
      );
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || "Failed to process action";
      setError(`Failed to ${action.toLowerCase()} transaction: ${errorMessage}`);
      showToast(errorMessage, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  // Filter transactions based on search, type, and status (client-side filtering on current page)
  const filteredTransactions = transactions.filter((transaction) => {
    const matchesSearch =
      transaction.transactionNumber.toLowerCase().includes(search.toLowerCase()) ||
      transaction.transactionType.toLowerCase().includes(search.toLowerCase()) ||
      transaction.amount.toString().includes(search);
    
    const matchesType = typeFilter ? transaction.transactionType === typeFilter : true;
    
    // Handle status filtering - treat LOADED and APPROVED as the same
    const matchesStatus = statusFilter 
      ? (statusFilter === "APPROVED" 
          ? (transaction.status === "LOADED" || transaction.status === "APPROVED")
          : transaction.status === statusFilter)
      : true;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  // Use filtered transactions for display
  const currentTransactions = filteredTransactions;

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, statusFilter]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Export to Excel
  const handleExportToExcel = () => {
    const exportData = filteredTransactions.map((transaction) => ({
      "Transaction Number": transaction.transactionNumber,
      "Amount": formatAmount(transaction.amount),
      "Transaction Type": transaction.transactionType,
      "Status": getNormalizedStatus(transaction.status),
      "Date": formatDate(transaction.createdAt),
    }));

    const csv = Papa.unparse(exportData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    const date = new Date().toISOString().split("T")[0];
    const filename = `transaction_history_${date}.csv`;
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6">
      {toast && (
        <div className={`fixed top-4 right-4 z-[10000] p-4 rounded-2xl shadow-2xl backdrop-blur-sm border-2 transform transition-all duration-500 animate-in slide-in-from-right ${
          toast.type === 'success' 
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 border-green-200 dark:border-green-700 text-green-800 dark:text-green-300' 
            : 'bg-gradient-to-r from-red-50 to-red-50 dark:from-red-900/30 dark:to-red-900/30 border-red-200 dark:border-red-700 text-red-800 dark:text-red-300'
        }`}>
          <div className="flex items-center space-x-3 max-w-sm">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
            }`}>
              {toast.type === 'success' ? (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm leading-tight">{toast.message}</p>
            </div>
            <button
              onClick={() => setToast(null)}
              className={`ml-2 rounded-full p-1 transition-colors ${
                toast.type === 'success' 
                  ? 'hover:bg-green-200 dark:hover:bg-green-800/50 text-green-600 dark:text-green-400' 
                  : 'hover:bg-red-200 dark:hover:bg-red-800/50 text-red-600 dark:text-red-400'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
      
      <div className="rounded-lg bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg border border-gray-100 dark:from-gray-dark dark:to-gray-dark dark:border-strokedark dark:shadow-card">
        <div className="flex items-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600 mr-4">
            <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-black dark:text-white">
            Transaction History
          </h2>
        </div>
        
        <div className="w-full overflow-x-auto">
          {/* Modern Controls Section */}
          <div className="mb-6">
            {/* Header with Title */}
            <div className="mb-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-semibold text-dark dark:text-white">
                  Manage Transactions
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {totalElements} total transactions
                </p>
              </div>
            </div>

            {/* Date Filters and Action Buttons Row */}
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                {/* Start Date */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    max={endDate}
                    onChange={(e) => {
                      const newStart = e.target.value;
                      setStartDate(newStart);
                      if (newStart > endDate) setEndDate(newStart);
                    }}
                    className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
                  />
                </div>

                {/* End Date */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(e) => {
                      const newEnd = e.target.value;
                      setEndDate(newEnd);
                      if (newEnd < startDate) setStartDate(newEnd);
                    }}
                    className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                {/* Column Filter Component */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">
                    Columns
                  </label>
                  <ColumnFilter
                    columns={columns}
                    columnVisibility={columnVisibility}
                    onToggleColumn={toggleColumnVisibility}
                  />
                </div>

                {/* Export Button */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">
                    Export
                  </label>
                  <button
                    onClick={() => setIsExportModalOpen(true)}
                    className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-green-700 focus:ring-2 focus:ring-green-600/20"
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
            </div>

            {/* Filters Card */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-4 shadow-sm dark:border-gray-700 dark:from-gray-800 dark:to-gray-800/50">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                {/* Search - Full width on mobile, flex on desktop */}
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Search by transaction number, type, amount..."
                    className="w-full rounded-lg border-0 bg-white px-4 py-2.5 pl-11 text-sm ring-1 ring-gray-300 transition-all placeholder:text-gray-400 focus:ring-2 focus:ring-primary dark:bg-gray-900 dark:ring-gray-600 dark:placeholder:text-gray-500 dark:focus:ring-primary"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <svg 
                    className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
                    fill="none" 
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
                    />
                  </svg>
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-600 dark:hover:bg-gray-700"
                    >
                      <svg width="14" height="14" fill="none" viewBox="0 0 24 24">
                        <path
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          d="M6 6l12 12M6 18L18 6"
                        />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Filters Group */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="hidden text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400 sm:block">
                      Filters:
                    </span>
                  </div>
                  
                  {/* Transaction Type Filter */}
                  <div className="relative">
                    <select
                      className="appearance-none rounded-lg border-0 bg-white px-4 py-2.5 pr-10 text-sm font-medium ring-1 ring-gray-300 transition-all focus:ring-2 focus:ring-primary dark:bg-gray-900 dark:ring-gray-600 dark:focus:ring-primary"
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                    >
                      <option value="">All Types</option>
                      <option value="NEFT">NEFT</option>
                      <option value="RTGS">RTGS</option>
                      <option value="UPI">UPI</option>
                      <option value="IMPS">IMPS</option>
                    </select>
                    <svg 
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                      fill="none" 
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 9l6 6 6-6"
                      />
                    </svg>
                  </div>

                  {/* Status Filter */}
                  <div className="relative">
                    <select
                      className="appearance-none rounded-lg border-0 bg-white px-4 py-2.5 pr-10 text-sm font-medium ring-1 ring-gray-300 transition-all focus:ring-2 focus:ring-primary dark:bg-gray-900 dark:ring-gray-600 dark:focus:ring-primary"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="">All Statuses</option>
                      <option value="SUBMITTED">Submitted</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    <svg 
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500"
                      fill="none" 
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 9l6 6 6-6"
                      />
                    </svg>
                  </div>

                  {/* Clear Filters */}
                  {(search || typeFilter || statusFilter) && (
                    <button
                      onClick={() => {
                        setSearch("");
                        setTypeFilter("");
                        setStatusFilter("");
                      }}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {loading && <LoadingOverlay />}
          
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                  {columnVisibility.transactionNumber && (
                    <TableHead className="h-12 px-4 text-left font-semibold text-dark dark:text-white">
                      Transaction Number
                    </TableHead>
                  )}
                  {columnVisibility.amount && (
                    <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                      Amount
                    </TableHead>
                  )}
                  {columnVisibility.transactionType && (
                    <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                      Transaction Type
                    </TableHead>
                  )}
                  {columnVisibility.status && (
                    <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                      Status
                    </TableHead>
                  )}
                  {columnVisibility.date && (
                    <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                      Date
                    </TableHead>
                  )}
                  <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentTransactions.length === 0 && !loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-gray-500 dark:text-gray-400">
                      No transactions found
                    </TableCell>
                  </TableRow>
                ) : (
                  currentTransactions.map((transaction, idx) => (
                    <TableRow
                      className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                      key={transaction.id || idx}
                    >
                      {columnVisibility.transactionNumber && (
                        <TableCell className="h-14 px-4">
                          <div className="font-medium text-dark dark:text-white">
                            {transaction.transactionNumber}
                          </div>
                        </TableCell>
                      )}
                      {columnVisibility.amount && (
                        <TableCell className="h-14 px-4 text-center">
                          <div className="font-semibold text-dark dark:text-white">
                            {formatAmount(transaction.amount)}
                          </div>
                        </TableCell>
                      )}
                      {columnVisibility.transactionType && (
                        <TableCell className="h-14 px-4 text-center">
                          <span className="inline-flex rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/20 dark:text-blue-400">
                            {transaction.transactionType}
                          </span>
                        </TableCell>
                      )}
                      {columnVisibility.status && (
                        <TableCell className="h-14 px-4 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              statusConfig[getNormalizedStatus(transaction.status) as keyof typeof statusConfig]?.color || 
                              "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
                            }`}
                          >
                            {statusConfig[getNormalizedStatus(transaction.status) as keyof typeof statusConfig]?.label || transaction.status}
                          </span>
                        </TableCell>
                      )}
                      {columnVisibility.date && (
                        <TableCell className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                          {formatDate(transaction.createdAt)}
                        </TableCell>
                      )}
                      <TableCell className="h-14 px-4">
                        {/* Don't show buttons if status is REJECTED, LOADED, or APPROVED */}
                        {transaction.status === "REJECTED" || transaction.status === "LOADED" || transaction.status === "APPROVED" ? (
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            -
                          </span>
                        ) : transaction.waitingForSuperAdminApproval && !transaction.waitingForClientAdminApproval ? (
                          <span className="text-xs text-blue-600 dark:text-blue-400">
                            Corporate admin approved, super admin pending
                          </span>
                        ) : transaction.waitingForClientAdminApproval && 
                         transaction.userId?.toString() !== currentUserId ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleTransactionAction(transaction.id, "APPROVED")}
                              disabled={actionLoading === transaction.id}
                              className="rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-green-700 focus:ring-2 focus:ring-green-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {actionLoading === transaction.id ? "..." : "Approve"}
                            </button>
                            <button
                              onClick={() => handleTransactionAction(transaction.id, "REJECT")}
                              disabled={actionLoading === transaction.id}
                              className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-red-700 focus:ring-2 focus:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {actionLoading === transaction.id ? "..." : "Reject"}
                            </button>
                          </div>
                        ) : transaction.userId?.toString() === currentUserId && transaction.waitingForClientAdminApproval ? (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            Self-approval not allowed
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            -
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalElements}
                itemsPerPage={itemsPerPage}
                onPageChange={handlePageChange}
                showInfo={true}
              />
            </div>
          )}
        </div>
      </div>

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        startDate={startDate}
        endDate={endDate}
        columnVisibility={columnVisibility}
        onError={(error) => showToast(error, 'error')}
      />
    </div>
  );
}
