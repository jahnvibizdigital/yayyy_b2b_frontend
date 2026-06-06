"use client";

import { useEffect, useState } from "react";
import { getMySales, MySale } from "@/lib/programsApi";
import {
  Package,
  TrendingUp,
  Calendar,
  RefreshCw,
  AlertCircle,
  ShoppingBag,
  FileText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface MySalesTabProps {
  programId: number;
}

export default function MySalesTab({ programId }: MySalesTabProps) {
  const [sales, setSales] = useState<MySale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    fetchSales();
  }, [programId, currentPage, pageSize]);

  const fetchSales = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getMySales(programId, currentPage, pageSize);
      setSales(response.content);
      setTotalPages(response.totalPages);
      setTotalElements(response.totalElements);
    } catch (err: any) {
      setError(err.message || "Failed to fetch submissions");
    } finally {
      setLoading(false);
    }
  };

  const getTotalSales = () => totalElements;

  const getTotalValue = () => {
    return sales.reduce((sum, sale) => sum + sale.amount, 0);
  };

  const getTotalPoints = () => {
    return sales.reduce((sum, sale) => sum + (sale.points || 0), 0);
  };

  const getApprovedPoints = () => {
    return sales
      .filter((sale) => sale.status?.toUpperCase() === "APPROVED")
      .reduce((sum, sale) => sum + (sale.points || 0), 0);
  };

  const getThisMonthSales = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    return sales.filter((sale) => {
      const saleDate = new Date(sale.saleDate);
      return (
        saleDate.getMonth() === currentMonth &&
        saleDate.getFullYear() === currentYear
      );
    }).length;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusColor = (status?: string) => {
    switch (status?.toUpperCase()) {
      case "APPROVED":
        return "bg-green-100 text-green-700";
      case "PENDING":
        return "bg-yellow-100 text-yellow-700";
      case "REJECTED":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3">
          <RefreshCw className="animate-spin text-gray-400" size={24} />
          <span className="text-lg text-gray-600">
            Loading your submissions...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-8">
        <div className="mb-4 flex items-center gap-3">
          <AlertCircle className="text-red-600" size={24} />
          <h3 className="text-lg font-semibold text-red-900">
            Error Loading Submissions
          </h3>
        </div>
        <p className="mb-4 text-red-700">{error}</p>
        <button
          onClick={fetchSales}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Submissions</h2>
          <p className="text-sm text-gray-600">
            View all your submissions for this program
          </p>
        </div>
        <button
          onClick={fetchSales}
          className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-blue-100 p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-200 p-2">
              <Package className="text-blue-700" size={20} />
            </div>
            <span className="text-sm font-medium text-blue-900">
              Total Submissions
            </span>
          </div>
          <p className="text-4xl font-bold text-blue-900">{getTotalSales()}</p>
          <p className="text-sm text-blue-700">transactions</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-blue-100 p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-200 p-2">
              <TrendingUp className="text-blue-700" size={20} />
            </div>
            <span className="text-sm font-medium text-blue-900">
              Total Amount
            </span>
          </div>
          <p className="text-4xl font-bold text-blue-900">
            {getTotalValue().toLocaleString()}
          </p>
          <p className="text-sm text-blue-700">total value</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-blue-100 p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-200 p-2">
              <Calendar className="text-blue-700" size={20} />
            </div>
            <span className="text-sm font-medium text-blue-900">
              This Month
            </span>
          </div>
          <p className="text-4xl font-bold text-blue-900">
            {getThisMonthSales()}
          </p>
          <p className="text-sm text-blue-700">submissions</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-blue-50 to-blue-100 p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-200 p-2">
              <TrendingUp className="text-blue-700" size={20} />
            </div>
            <span className="text-sm font-medium text-blue-900">
              Earned Points
            </span>
          </div>
          <p className="text-4xl font-bold text-blue-900">
            {getApprovedPoints().toLocaleString()}
          </p>
          <p className="text-sm text-blue-700">approved points</p>
        </div>
      </div>

      {/* Submissions List */}
      {sales.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
          <ShoppingBag className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="mb-2 text-xl font-semibold text-gray-900">
            No Submissions Yet
          </h3>
          <p className="text-gray-600">
            You haven't recorded any submissions for this program yet.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white">
          <div className="border-b border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Submission History
            </h3>
            <p className="text-sm text-gray-600">
              {totalElements}{" "}
              {totalElements === 1 ? "submission" : "submissions"} total
            </p>
          </div>
          <div className="divide-y divide-gray-200">
            {sales.map((sale) => (
              <div
                key={sale.id}
                className="p-6 transition-colors hover:bg-gray-50"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="mb-2 flex items-center gap-3">
                      <div className="rounded-lg bg-blue-100 p-2">
                        <Package className="text-blue-600" size={18} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900">
                          {sale.targetName}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {sale.programName} • Sale ID: {sale.id}
                        </p>
                      </div>
                    </div>

                    <div className="ml-11 space-y-2">
                      <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="text-gray-400" size={16} />
                          <span className="text-gray-600">Amount:</span>
                          <span className="font-semibold text-gray-900">
                            {sale.amount.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="text-gray-400" size={16} />
                          <span className="text-gray-600">Date:</span>
                          <span className="font-semibold text-gray-900">
                            {formatDate(sale.saleDate)}
                          </span>
                        </div>
                        {sale.points !== undefined && sale.points > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                              🎉 {sale.points.toLocaleString()} Points
                            </span>
                          </div>
                        )}
                      </div>

                      {sale.notes && (
                        <div className="flex items-start gap-2 text-sm">
                          <FileText
                            className="mt-0.5 text-gray-400"
                            size={16}
                          />
                          <div>
                            <span className="text-gray-600">Notes:</span>
                            <p className="mt-1 text-gray-700">{sale.notes}</p>
                          </div>
                        </div>
                      )}

                      {sale.proofUrl && (
                        <div className="flex items-start gap-2 text-sm">
                          <FileText
                            className="mt-0.5 text-gray-400"
                            size={16}
                          />
                          <div>
                            <span className="text-gray-600">Proof:</span>
                            <a
                              href={sale.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 text-blue-600 hover:underline"
                            >
                              View Proof
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="ml-4 flex flex-col items-end gap-2">
                    {sale.status && (
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
                          sale.status,
                        )}`}
                      >
                        {sale.status}
                      </span>
                    )}
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-600">
                        {sale.amount.toLocaleString()}
                      </div>
                      <div className="text-xs text-gray-600">units</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalElements > 0 && (
            <div className="flex items-center justify-between border-t border-gray-200 p-6">
              <div className="text-sm text-gray-600">
                Showing {currentPage * pageSize + 1} to{" "}
                {Math.min((currentPage + 1) * pageSize, totalElements)} of{" "}
                {totalElements} submissions
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(0, prev - 1))
                  }
                  disabled={currentPage === 0}
                  className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {totalPages > 0 &&
                    Array.from({ length: totalPages }, (_, i) => i).map(
                      (page) => {
                        // Show first page, last page, current page, and pages around current
                        if (
                          page === 0 ||
                          page === totalPages - 1 ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={`min-w-[40px] rounded-lg px-3 py-2 text-sm font-medium ${
                                currentPage === page
                                  ? "bg-blue-600 text-white"
                                  : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                              }`}
                            >
                              {page + 1}
                            </button>
                          );
                        } else if (
                          page === currentPage - 2 ||
                          page === currentPage + 2
                        ) {
                          return (
                            <span key={page} className="px-2 text-gray-400">
                              ...
                            </span>
                          );
                        }
                        return null;
                      },
                    )}
                </div>
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))
                  }
                  disabled={currentPage === totalPages - 1 || totalPages <= 1}
                  className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
