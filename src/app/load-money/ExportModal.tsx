"use client";

import { useState } from "react";
import { exportTransactionHistoryReport } from "@/lib/reportsApi";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  startDate: string;
  endDate: string;
  columnVisibility: Record<string, boolean>;
  onError: (error: string) => void;
}

export default function ExportModal({
  isOpen,
  onClose,
  startDate,
  endDate,
  columnVisibility,
  onError,
}: ExportModalProps) {
  const [exportLoading, setExportLoading] = useState(false);

  // Map display column names to API column names
  const columnNameMapping: Record<string, string> = {
    "transactionNumber": "Transaction Number",
    "amount": "Points",
    "transactionType": "Transaction Type",
    "status": "Status",
    "date": "Date",
  };

  // Get selected columns for export
  const getSelectedColumns = () => {
    return Object.entries(columnVisibility)
      .filter(([columnKey, isVisible]) => isVisible)
      .map(([columnKey, _]) => columnNameMapping[columnKey] || columnKey);
  };

  const handleExport = async (format: "pdf" | "csv" | "excel") => {
    setExportLoading(true);
    try {
      const selectedColumns = getSelectedColumns();
      console.log("Exporting with columns:", selectedColumns); // Debug log
      await exportTransactionHistoryReport(format, startDate, endDate, selectedColumns);
      onClose();
    } catch (err) {
      onError(
        err instanceof Error ? err.message : "Failed to export transaction history report"
      );
      console.error("Error exporting transaction history report:", err);
    } finally {
      setExportLoading(false);
    }
  };

  if (!isOpen) return null;

  const selectedColumnsCount = getSelectedColumns().length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-dark dark:text-white">
            Export Transaction History
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <svg width="20" height="20" fill="none" viewBox="0 0 24 24">
              <path
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M18 6L6 18M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
          Export transaction history for the period from{" "}
          <strong>{startDate}</strong> to <strong>{endDate}</strong>
        </p>

        <div className="mb-6 rounded-lg bg-gray-50 p-3 dark:bg-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>{selectedColumnsCount}</strong> columns selected for export:
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            {Object.entries(columnVisibility)
              .filter(([columnKey, isVisible]) => isVisible)
              .map(([columnKey]) => (
                <span
                  key={columnKey}
                  className="inline-flex rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
                >
                  {columnNameMapping[columnKey] || columnKey}
                </span>
              ))}
          </div>
        </div>

        <div className="space-y-3">
          {/* PDF Export */}
          <button
            onClick={() => handleExport("pdf")}
            disabled={exportLoading}
            className="flex w-full items-center gap-3 rounded-lg border border-gray-200 p-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-100 dark:bg-red-900/20">
              <svg
                width="20"
                height="20"
                fill="currentColor"
                className="text-red-600 dark:text-red-400"
                viewBox="0 0 24 24"
              >
                <path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V9H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V9H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v1h1.5v1.5H17.5V9h4v1.5zM9 10.5h1v-1H9v1z" />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-dark dark:text-white">
                PDF Report
              </h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Download as PDF document
              </p>
            </div>
          </button>

          {/* CSV Export */}
          <button
            onClick={() => handleExport("csv")}
            disabled={exportLoading}
            className="flex w-full items-center gap-3 rounded-lg border border-gray-200 p-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/20">
              <svg
                width="20"
                height="20"
                fill="currentColor"
                className="text-blue-600 dark:text-blue-400"
                viewBox="0 0 24 24"
              >
                <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-dark dark:text-white">
                CSV File
              </h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Download as comma-separated values
              </p>
            </div>
          </button>

          {/* Excel Export */}
          <button
            onClick={() => handleExport("excel")}
            disabled={exportLoading}
            className="flex w-full items-center gap-3 rounded-lg border border-gray-200 p-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/20">
              <svg
                width="20"
                height="20"
                fill="currentColor"
                className="text-green-600 dark:text-green-400"
                viewBox="0 0 24 24"
              >
                <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
              </svg>
            </div>
            <div>
              <h4 className="font-medium text-dark dark:text-white">
                Excel File
              </h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Download as Excel spreadsheet
              </p>
            </div>
          </button>
        </div>

        {exportLoading && (
          <div className="mt-4 text-center">
            <div className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <svg
                width="16"
                height="16"
                className="animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="opacity-25"
                />
                <path
                  fill="currentColor"
                  className="opacity-75"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Preparing download...
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
