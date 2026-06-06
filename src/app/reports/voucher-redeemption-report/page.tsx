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
import { fetchOrderReports } from "@/lib/reportsApi";

interface OrderReport {
  orderId: string;
  voucherType: string;
  receiptName: string;
  pointsRedeemed: number;
  paymentMode: string;
  status: string;
  createdDate: string;
  voucherValue: number;
}

interface ApiResponse {
  content: OrderReport[];
  totalElements: number;
  totalPages: number;
  size: number;
  page: number;
}

export default function UsersDashboard() {
  const [reports, setReports] = useState<OrderReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0); // API uses 0-based pagination
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [pageSize] = useState(20);

  // Date filters
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    const oneMonthAgo = new Date(
      today.getFullYear(),
      today.getMonth() - 1,
      today.getDate(),
    );
    return oneMonthAgo.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });

  // Export modal state
  const [showExportModal, setShowExportModal] = useState(false);

  // Column visibility state
  const [columnVisibility, setColumnVisibility] = useState({
    orderId: true,
    voucherType: true,
    receiptName: true,
    pointsRedeemed: true,
    paymentMode: true,
    status: true,
    createdDate: true,
    voucherValue: true,
  });

  const accessToken = localStorage.getItem("accessToken") || "";

  // Column definitions for easier management
  const columns = [
    { key: "orderId", label: "Order ID" },
    { key: "voucherType", label: "Voucher Type" },
    { key: "receiptName", label: "Receipt Name" },
    { key: "pointsRedeemed", label: "Points Redeemed" },
    { key: "paymentMode", label: "Payment Mode" },
    { key: "status", label: "Status" },
    { key: "createdDate", label: "Created Date" },
    { key: "voucherValue", label: "Voucher Value" },
  ];

  // Toggle column visibility
  const toggleColumnVisibility = (columnKey: string) => {
    if (columnKey in columnVisibility) {
      setColumnVisibility((prev) => ({
        ...prev,
        [columnKey]: !prev[columnKey as keyof typeof columnVisibility],
      }));
    }
  };

  // Fetch reports from API
  const fetchReports = async (page: number = 0) => {
    if (!accessToken) {
      setError("No access token found");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await fetchOrderReports(page, pageSize, startDate, endDate);

      setReports((data.content as unknown as OrderReport[]) || []);
      setTotalPages(data.totalPages || 0);
      setTotalItems(data.totalElements || 0);
      setCurrentPage(data.page || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch reports");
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
    COMPLETED: {
      label: "Completed",
      color:
        "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
    },
    CANCELLED: {
      label: "Cancelled",
      color: "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400",
    },
    PROCESSING: {
      label: "Processing",
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400",
    },
  };

  return (
    <>
      <Breadcrumb pageName="Reports" />

      <div className="container mx-auto min-h-screen bg-white px-4 py-8 dark:bg-gray-900">
        <div
          className={cn(
            "grid rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
          )}
        >
          <h2 className="mb-4 text-body-2xlg font-bold text-dark dark:text-white">
            Voucher Redemption Reports
          </h2>

          <div className="w-full overflow-x-auto">
            {/* Controls Row: Date Filters and Export */}
            <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center sm:whitespace-nowrap">
              <div className="flex flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center">
                {/* Start Date */}
                <div className="flex flex-col gap-1">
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

            <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 whitespace-nowrap">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                    {columnVisibility.orderId && (
                      <TableHead className="h-12 px-4 text-left font-semibold text-dark dark:text-white">
                        Order ID
                      </TableHead>
                    )}
                    {columnVisibility.voucherType && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Voucher Type
                      </TableHead>
                    )}
                    {columnVisibility.receiptName && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Receipt Name
                      </TableHead>
                    )}
                    {columnVisibility.voucherValue && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Voucher Value
                      </TableHead>
                    )}
                    {columnVisibility.pointsRedeemed && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Points Redeemed
                      </TableHead>
                    )}
                    {columnVisibility.paymentMode && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Payment Mode
                      </TableHead>
                    )}
                    {columnVisibility.status && (
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Status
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
                        colSpan={
                          Object.values(columnVisibility).filter(Boolean).length
                        }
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
                        key={`${report.orderId}-${report.receiptName}-${idx}`}
                      >
                        {columnVisibility.orderId && (
                          <TableCell className="h-14 px-4">
                            <div className="font-mono text-sm text-dark dark:text-white">
                              {report.orderId}
                            </div>
                          </TableCell>
                        )}
                        {columnVisibility.voucherType && (
                          <TableCell className="h-14 px-4 text-center">
                            <span className="inline-flex rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-800 dark:text-blue-300">
                              {report.voucherType.replace(/_/g, " ")}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.receiptName && (
                          <TableCell className="h-14 px-4 text-center">
                            <div className="text-sm text-dark dark:text-white">
                              {report.receiptName}
                            </div>
                          </TableCell>
                        )}
                        {columnVisibility.voucherValue && (
                          <TableCell className="h-14 px-4 text-center">
                            <span className="font-semibold text-blue-600 dark:text-blue-400">
                              {formatCurrency(report.voucherValue)}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.pointsRedeemed && (
                          <TableCell className="h-14 px-4 text-center">
                            <span className="font-semibold text-green-600 dark:text-green-400">
                              {report.pointsRedeemed.toLocaleString()}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.paymentMode && (
                          <TableCell className="h-14 px-4 text-center">
                            <span className="inline-flex rounded-md bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                              {report.paymentMode}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.status && (
                          <TableCell className="h-14 px-4 text-center">
                            <span
                              className={`inline-flex rounded-md px-2.5 py-1 text-xs font-medium ${
                                statusConfig[
                                  report.status as keyof typeof statusConfig
                                ]?.color ||
                                "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                              }`}
                            >
                              {statusConfig[
                                report.status as keyof typeof statusConfig
                              ]?.label || report.status}
                            </span>
                          </TableCell>
                        )}
                        {columnVisibility.createdDate && (
                          <TableCell className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                            {(() => {
                              // Handle DD-MM-YYYY format from API
                              const parts = report.createdDate?.split("-");
                              if (parts && parts.length === 3) {
                                const [day, month, year] = parts;
                                const date = new Date(
                                  `${year}-${month}-${day}`,
                                );
                                if (!isNaN(date.getTime())) {
                                  return date.toLocaleDateString("en-IN", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                  });
                                }
                              }
                              return report.createdDate || "-";
                            })()}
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
