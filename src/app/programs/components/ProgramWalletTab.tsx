"use client";

import { useState, useEffect } from "react";
import {
  ProgramDetails,
  getProgramAllocations,
  ProgramAllocation,
} from "@/lib/programsApi";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ProgramWalletTabProps {
  program: ProgramDetails;
  onProgramUpdate?: () => void;
}

const getStatusBadgeColor = (status: string) => {
  switch (status?.toUpperCase()) {
    case "APPROVED":
      return "bg-green-100 text-green-800";
    case "PENDING":
      return "bg-yellow-100 text-yellow-800";
    case "REJECTED":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const getTransactionLabel = (transaction: ProgramAllocation) => {
  if (transaction.receiverRole === "USER") {
    return "User Allocation";
  } else if (transaction.receiverRole === "MANAGER") {
    return "Manager Allocation";
  } else if (
    transaction.receiverRole === "PROGRAM" &&
    transaction.receiverName === "Program Wallet"
  ) {
    return "Points Added";
  } else if (
    transaction.receiverRole === "MASTER" &&
    transaction.receiverName === "Master Wallet"
  ) {
    return "Budget Transfer";
  }
  return "Other Transaction";
};

const getTransactionBadge = (transaction: ProgramAllocation) => {
  if (transaction.receiverRole === "USER") {
    return { label: "allocation user", color: "bg-blue-100 text-blue-800" };
  } else if (transaction.receiverRole === "MANAGER") {
    return { label: "allocation manager", color: "bg-purple-100 text-purple-800" };
  } else if (
    transaction.receiverRole === "PROGRAM" &&
    transaction.receiverName === "Program Wallet"
  ) {
    return { label: "master to program", color: "bg-green-100 text-green-800" };
  } else if (
    transaction.receiverRole === "MASTER" &&
    transaction.receiverName === "Master Wallet"
  ) {
    return { label: "program to master", color: "bg-gray-100 text-gray-800" };
  }
  return { label: "other", color: "bg-gray-100 text-gray-800" };
};

export default function ProgramWalletTab({
  program,
  onProgramUpdate,
}: ProgramWalletTabProps) {
  const [allocations, setAllocations] = useState<ProgramAllocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    loadAllocations();
  }, [program.programId, currentPage]);

  const loadAllocations = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getProgramAllocations(
        program.programId,
        currentPage,
        pageSize,
      );
      setAllocations(response.content || []);
      setTotalPages(response.totalPages || 0);
      setTotalElements(response.totalElements || 0);
    } catch (err: any) {
      console.error("Failed to load allocations:", err);
      setError(err.message || "Failed to load allocations");
    } finally {
      setLoading(false);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  // Filter out transactions with 0 points
  const filteredAllocations = allocations.filter(
    (allocation) => allocation.pointsAllocated !== 0
  );
  const filteredCount = filteredAllocations.length;

  return (
    <div className="space-y-6">
      {/* Transaction History */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-xl font-bold text-gray-900">
          Transaction History ({filteredCount})
        </h2>
        <p className="mb-6 text-gray-600">
          All point allocations for this program
        </p>

        {loading ? (
          <div className="rounded-lg bg-gray-50 py-12 text-center">
            <p className="text-gray-500">Loading transactions...</p>
          </div>
        ) : error ? (
          <div className="rounded-lg bg-gray-50 py-12 text-center">
            <p className="text-red-500">{error}</p>
          </div>
        ) : filteredAllocations.length === 0 ? (
          <div className="rounded-lg bg-gray-50 py-12 text-center">
            <p className="text-gray-500">No transactions found</p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-gray-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Transaction Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Receiver
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Points Allocated
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Approved By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {filteredAllocations.map((transaction) => {
                    const badge = getTransactionBadge(transaction);
                    return (
                      <tr key={transaction.id} className="hover:bg-gray-50">
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {getTransactionLabel(transaction)}
                          </div>
                          <span
                            className={`mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.color}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {transaction.receiverName}
                          </div>
                          {transaction.receiverEmail && (
                            <div className="text-xs text-gray-500">
                              {transaction.receiverEmail}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div
                            className={`text-sm font-medium ${
                              transaction.receiverRole === "MASTER"
                                ? "text-gray-900"
                                : transaction.pointsAllocated < 0
                                  ? "text-red-600"
                                  : "text-green-600"
                            }`}
                          >
                            {transaction.pointsAllocated < 0 ? "-" : "+"}
                            {Math.abs(transaction.pointsAllocated).toLocaleString()}{" "}
                            pts
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {transaction.approvedByName || "Auto"}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="text-sm text-gray-900">
                            {transaction.approvedAt
                              ? new Date(
                                  transaction.approvedAt,
                                ).toLocaleDateString()
                              : "Auto"}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeColor(
                              transaction.status,
                            )}`}
                          >
                            {transaction.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredCount > 0 && (
              <div className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-6 py-4">
                <div className="text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {currentPage * pageSize + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min((currentPage + 1) * pageSize, filteredCount)}
                  </span>{" "}
                  of <span className="font-medium">{filteredCount}</span>{" "}
                  transactions
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrevPage}
                    disabled={currentPage === 0}
                    className={`rounded-lg p-2 ${
                      currentPage === 0
                        ? "cursor-not-allowed bg-gray-100 text-gray-400"
                        : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <span className="text-sm text-gray-700">
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  <button
                    onClick={handleNextPage}
                    disabled={currentPage >= totalPages - 1}
                    className={`rounded-lg p-2 ${
                      currentPage >= totalPages - 1
                        ? "cursor-not-allowed bg-gray-100 text-gray-400"
                        : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
