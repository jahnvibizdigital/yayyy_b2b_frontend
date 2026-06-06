"use client";

import {
  ProgramDetails,
  getPendingProgramSalesByProgram,
  getProgramSalesHistory,
  ProgramSale,
  approveProgramSale,
  rejectProgramSale,
  PaginatedProgramSalesResponse,
} from "@/lib/programsApi";
import {
  ShoppingBag,
  CheckCircle,
  XCircle,
  History,
  Clock,
} from "lucide-react";
import { useEffect, useState } from "react";
import Pagination from "@/components/ui/pagination";

interface OfflineSalesTabProps {
  program: ProgramDetails;
}

export default function OfflineSalesTab({ program }: OfflineSalesTabProps) {
  const [activeTab, setActiveTab] = useState<"pending" | "history">("pending");
  const [sales, setSales] = useState<ProgramSale[]>([]);
  const [historySales, setHistorySales] = useState<ProgramSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [historyCurrentPage, setHistoryCurrentPage] = useState(1);
  const [historyTotalElements, setHistoryTotalElements] = useState(0);
  const [historyTotalPages, setHistoryTotalPages] = useState(0);

  useEffect(() => {
    if (activeTab === "pending") {
      fetchPendingSales();
    } else {
      fetchHistorySales();
    }
  }, [currentPage, historyCurrentPage, activeTab]);

  const fetchPendingSales = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPendingProgramSalesByProgram(
        program.programId,
        currentPage - 1,
        pageSize,
      );
      setSales(data.content);
      setTotalElements(data.totalElements);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || "Failed to fetch pending sales");
    } finally {
      setLoading(false);
    }
  };

  const fetchHistorySales = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getProgramSalesHistory(
        program.programId,
        historyCurrentPage - 1,
        pageSize,
      );
      setHistorySales(data.content);
      setHistoryTotalElements(data.totalElements);
      setHistoryTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message || "Failed to fetch sales history");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (saleId: number) => {
    setProcessingIds((prev) => new Set(prev).add(saleId));
    try {
      await approveProgramSale(saleId);
      await fetchPendingSales();
    } catch (err: any) {
      setError(err.message || "Failed to approve sale");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(saleId);
        return next;
      });
    }
  };

  const handleReject = async (saleId: number) => {
    setProcessingIds((prev) => new Set(prev).add(saleId));
    try {
      await rejectProgramSale(saleId);
      await fetchPendingSales();
    } catch (err: any) {
      setError(err.message || "Failed to reject sale");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(saleId);
        return next;
      });
    }
  };

  const handlePageChange = (page: number) => {
    if (activeTab === "pending") {
      setCurrentPage(page);
    } else {
      setHistoryCurrentPage(page);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Offline Targets</h2>
        <p className="mt-1 text-gray-600">
          Sales submitted by managers for this program
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          <button
            onClick={() => setActiveTab("pending")}
            className={`flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
              activeTab === "pending"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
            }`}
          >
            <Clock size={18} />
            Pending Approvals
            {totalElements > 0 && (
              <span
                className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  activeTab === "pending"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {totalElements}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-medium transition-colors ${
              activeTab === "history"
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
            }`}
          >
            <History size={18} />
            History
            {historyTotalElements > 0 && (
              <span
                className={`ml-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  activeTab === "history"
                    ? "bg-blue-100 text-blue-600"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {historyTotalElements}
              </span>
            )}
          </button>
        </nav>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-red-800">{error}</p>
        </div>
      )}

      {/* Offline Targets List */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="py-16 text-center">
            <p className="text-gray-600">
              {activeTab === "pending"
                ? "Loading pending sales..."
                : "Loading sales history..."}
            </p>
          </div>
        ) : activeTab === "pending" && sales.length === 0 ? (
          <div className="p-6 py-16 text-center">
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-gray-100 p-4">
                <ShoppingBag className="text-gray-400" size={48} />
              </div>
            </div>
            <p className="mb-2 text-lg text-gray-600">
              No pending Offline Targets
            </p>
            <p className="text-sm text-gray-500">
              Offline Target submissions will appear here
            </p>
          </div>
        ) : activeTab === "history" && historySales.length === 0 ? (
          <div className="p-6 py-16 text-center">
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-gray-100 p-4">
                <History className="text-gray-400" size={48} />
              </div>
            </div>
            <p className="mb-2 text-lg text-gray-600">No sales history</p>
            <p className="text-sm text-gray-500">
              Approved and rejected sales will appear here
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Sale ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Target
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Points
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Sale Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Status
                    </th>
                    {activeTab === "pending" && (
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {(activeTab === "pending" ? sales : historySales).map(
                    (sale) => (
                      <tr key={sale.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900">
                          #{sale.id}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div>
                            <div className="text-sm font-medium capitalize text-gray-900">
                              {sale.userName}
                            </div>
                            {sale.userEmail && (
                              <div className="text-xs text-gray-500">
                                {sale.userEmail}
                              </div>
                            )}
                            <div className="text-xs text-gray-400">
                              ID: {sale.userId}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {sale.targetName}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                          {sale.amount.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                            🎉 {sale.points} Points
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                          {new Date(sale.saleDate).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              sale.status === "PENDING"
                                ? "bg-yellow-100 text-yellow-800"
                                : sale.status === "APPROVED"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                            }`}
                          >
                            {sale.status}
                          </span>
                        </td>
                        {activeTab === "pending" && (
                          <td className="whitespace-nowrap px-6 py-4 text-sm font-medium">
                            {sale.status === "PENDING" && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleApprove(sale.id)}
                                  disabled={processingIds.has(sale.id)}
                                  className="inline-flex items-center gap-1 text-green-600 hover:text-green-900 disabled:opacity-50"
                                >
                                  <CheckCircle size={16} />
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleReject(sale.id)}
                                  disabled={processingIds.has(sale.id)}
                                  className="inline-flex items-center gap-1 text-red-600 hover:text-red-900 disabled:opacity-50"
                                >
                                  <XCircle size={16} />
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={
                activeTab === "pending" ? currentPage : historyCurrentPage
              }
              totalPages={
                activeTab === "pending" ? totalPages : historyTotalPages
              }
              totalItems={
                activeTab === "pending" ? totalElements : historyTotalElements
              }
              itemsPerPage={pageSize}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>
    </div>
  );
}
