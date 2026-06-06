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
import ColumnFilter from "@/components/ui/ColumnFilter";
import { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { cn } from "@/lib/utils";
import ExportModal from "./ExportModal";
import { fetchBudgetAllocationReports } from "@/lib/reportsApi";

interface BudgetAllocationReport {
  budgetId: number;
  amount: number;
  createdDate: string;
  manager: string;
  comment: string;
  status: string;
}

interface ApiResponse {
  content: BudgetAllocationReport[];
  totalElements: number;
  totalPages: number;
  size: number;
  page: number;
}

export default function UsersDashboard() {
  const [reports, setReports] = useState<BudgetAllocationReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0); // API uses 0-based pagination
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [pageSize] = useState(20);

  // Date filters
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    const oneMonthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    return oneMonthAgo.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  // Export modal state
  const [showExportModal, setShowExportModal] = useState(false);

  // Column visibility state
  const [columnVisibility, setColumnVisibility] = useState({
    budgetId: true,
    manager: true,
    amount: true,
    status: true,
    comment: true,
    createdDate: true,
  });

  const accessToken = localStorage.getItem("accessToken") || "";

  // Column definitions for easier management
  const columns = [
    { key: 'budgetId', label: 'Budget ID' },
    { key: 'manager', label: 'Manager' },
    { key: 'amount', label: 'Amount' },
    { key: 'status', label: 'Status' },
    { key: 'comment', label: 'Comment' },
    { key: 'createdDate', label: 'Created Date' },
  ];

  // Toggle column visibility
  const toggleColumnVisibility = (columnKey: string) => {
    if (columnKey in columnVisibility) {
      setColumnVisibility(prev => ({
        ...prev,
        [columnKey]: !prev[columnKey as keyof typeof columnVisibility]
      }));
    }
  };

  // Fetch reports from API
  const fetchReports = async (page: number = 0) => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchBudgetAllocationReports(page, pageSize, startDate, endDate);

      setReports(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalItems(data.totalElements || 0);
      setCurrentPage(data.page || 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch reports"
      );
      console.error("Error fetching reports:", err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load and when dates change
  useEffect(() => {
    fetchReports(0);
    setCurrentPage(0);
  }, [startDate, endDate]);

  // Handle pagination change
  const handlePageChange = (page: number) => {
    const apiPage = page - 1; // Convert 1-based to 0-based
    fetchReports(apiPage);
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  // Status configuration
  const statusConfig = {
    PENDING: {
      label: "Pending",
      color:
        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
    },
    APPROVED: {
      label: "Approved",
      color:
        "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
    },
    LOADED: {
      label: "Loaded",
      color:
        "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
    },
    REJECTED: {
      label: "Rejected",
      color: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
    },
  };

  return (
    <>
      <Breadcrumb pageName="Reports" />

      <div className="container mx-auto min-h-screen bg-white px-4 py-8 dark:bg-gray-900">
        <div
          className={cn(
            "grid rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card"
          )}
        >
          <h2 className="mb-4 text-body-2xlg font-bold text-dark dark:text-white">
            Budget Allocation Reports
          </h2>

          <div className="w-full overflow-x-auto">
            {/* Controls Row: Date Filters and Export */}
            <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center sm:whitespace-nowrap">
              <div className="flex flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center">
                {/* Start Date */}
                <div className="flex flex-col gap-1" >
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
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
                    onChange={(e) => setEndDate(e.target.value)}
                    className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
                  />
                </div>

                {/* Column Filter Component */}
                <ColumnFilter
                  columns={columns}
                  columnVisibility={columnVisibility}
                  onToggleColumn={toggleColumnVisibility}
                />

                {/* Export Button */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">
                    Export
                  </label>
                  <button
                    onClick={() => setShowExportModal(true)}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-green-700 focus:ring-2 focus:ring-green-600/20 disabled:opacity-50"
                  >
                    <svg
                      width="16"
                      height="16"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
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

              {/* Total Items Display */}
              <div className="text-sm text-gray-600 dark:text-gray-300">
                Total Records: {totalItems.toLocaleString()}
              </div>
            </div>

            {loading && <LoadingOverlay />}

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
                {error}
              </div>
            )}

            <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 overflow-hidden whitespace-nowrap">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                    {columnVisibility.budgetId && (
                      <TableHead className="h-12 px-4 text-left font-semibold text-dark dark:text-white">
                        Budget ID
                      </TableHead>
                    )}
                    {columnVisibility.manager && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Manager
                      </TableHead>
                    )}
                    {columnVisibility.amount && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Amount
                      </TableHead>
                    )}
                    {columnVisibility.status && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Status
                      </TableHead>
                    )}
                    {columnVisibility.comment && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Comment
                      </TableHead>
                    )}
                    {columnVisibility.createdDate && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Created Date
                      </TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={Object.values(columnVisibility).filter(Boolean).length}
                        className="h-24 text-center text-gray-500 dark:text-gray-400"
                      >
                        {loading
                          ? "Loading..."
                          : "No reports found for the selected date range."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    reports.map((report, idx) => (
                      <TableRow
                        className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                        key={report.budgetId || idx}
                      >
                        {columnVisibility.budgetId && (
                          <TableCell className="h-14 px-4">
                            <div className="font-mono text-sm text-dark dark:text-white">
                              #{report.budgetId}
                            </div>
                          </TableCell>
                        )}
                        {columnVisibility.manager && (
                          <TableCell className="h-14 px-4 text-center">
                            <div className="text-sm font-medium text-dark dark:text-white">
                              {report.manager}
                            </div>
                          </TableCell>
                        )}
                        {columnVisibility.amount && (
                          <TableCell className="h-14 px-4 text-center">
                            <span className="font-semibold text-green-600 dark:text-green-400">
                              {formatCurrency(report.amount)}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.status && (
                          <TableCell className="h-14 px-4 text-center">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                statusConfig[
                                  report.status as keyof typeof statusConfig
                                ]?.color ||
                                "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400"
                              }`}
                            >
                              {statusConfig[
                                report.status as keyof typeof statusConfig
                              ]?.label || report.status}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.comment && (
                          <TableCell className="h-14 px-4 text-center">
                            <div className="text-sm text-gray-600 dark:text-gray-300 max-w-xs truncate" title={report.comment}>
                              {report.comment || '-'}
                            </div>
                          </TableCell>
                        )}
                        {columnVisibility.createdDate && (
                          <TableCell className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                            {report.createdDate}
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Component */}
            {totalPages > 0 && (
              <Pagination
                currentPage={currentPage + 1} // Convert 0-based to 1-based for display
                totalPages={totalPages}
                totalItems={totalItems}
                itemsPerPage={pageSize}
                onPageChange={handlePageChange}
                showInfo={true}
                maxVisiblePages={5}
              />
            )}
          </div>
        </div>
      </div>

      <ExportModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        startDate={startDate}
        endDate={endDate}
        columnVisibility={columnVisibility}
        onError={setError}
      />
    </>
  );
}
