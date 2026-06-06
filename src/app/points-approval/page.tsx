"use client";

import LoadingOverlay from "@/components/LoadingOverlay";
import Pagination from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SortableTableHead } from "@/components/ui/SortableTableHead";
import { useSorting } from "@/hooks/useSorting";
import { API_BASE_URL } from "@/config/api";
import { useState, useEffect } from "react";
import axios from "axios";

interface PointsAllocation {
  id: number;
  createdBy: number;
  creatorName: string;
  userId: number;
  amount: number;
  status: string;
  createdAt: string;
  comment: string;
}

interface PaginatedResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: PointsAllocation[];
}

export default function Page() {
  const [allocations, setAllocations] = useState<PointsAllocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const { 
    sortedData: sortedAllocations, 
    handleSort: originalHandleSort, 
    getSortIcon: originalGetSortIcon 
  } = useSorting({
    data: allocations,
    defaultSortKey: 'createdAt',
    defaultSortDirection: 'desc'
  });

  const handleSort = (key: string) => {
    originalHandleSort(key as keyof PointsAllocation);
  };

  const getSortIcon = (key: string) => {
    return originalGetSortIcon(key as keyof PointsAllocation);
  };

  const showToastMessage = (message: string, type: "success" | "error") => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 4000);
  };

  useEffect(() => {
    fetchAllocations();
    getCurrentUser();
  }, [currentPage, itemsPerPage]);

  const getCurrentUser = () => {
    const userId = localStorage.getItem("userId");
    if (userId) {
      setCurrentUserId(parseInt(userId));
    }
  };

  const fetchAllocations = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("accessToken");

      const response = await axios.get<PaginatedResponse>(
        `${API_BASE_URL}/api/v1/allocate-points/requests`,
        {
          params: {
            page: currentPage,
            size: itemsPerPage,
          },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = response.data;
      setAllocations(data.content || []);
      setTotalItems(data.totalElements || 0);
      setTotalPages(data.totalPages || 0);
    } catch (err) {
      const errorMessage = axios.isAxiosError(err)
        ? err.response?.data?.message || err.message
        : "An error occurred";
      setError(errorMessage);
      showToastMessage(errorMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (allocation: PointsAllocation, action: "APPROVED" | "REJECT") => {
    try {
      setActionLoading(allocation.id);
      const token = localStorage.getItem("accessToken");
      
      await axios.post(
        `${API_BASE_URL}/api/v1/allocate-points/${allocation.id}/approve`,
        {
          action: action,
          comment: action === "APPROVED" ? "Approved by manager" : "Rejected by manager"
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      showToastMessage(
        `Allocation #${allocation.id} ${action.toLowerCase()} successfully!`,
        "success"
      );

      await fetchAllocations();
    } catch (err) {
      const errorMessage = axios.isAxiosError(err)
        ? err.response?.data?.message || `Failed to ${action.toLowerCase()} allocation`
        : `Failed to ${action.toLowerCase()} allocation`;
      setError(errorMessage);
      showToastMessage(errorMessage, "error");
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatAmount = (amount: number) => {
    return `💎${amount.toFixed(2)}`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "APPROVED":
        return "bg-green-100 text-green-800";
      case "REJECTED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatStatus = (status: string) => {
    return status
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Calculate pagination values
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAllocations = sortedAllocations;

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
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
            onClick={() => {
              setError(null);
              fetchAllocations();
            }}
            className="mt-4 rounded bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-4 right-4 z-[60] animate-slide-in-right">
          <div className={`rounded-lg p-4 shadow-lg ${
            toastType === "success" 
              ? "bg-green-500 text-white" 
              : "bg-red-500 text-white"
          }`}>
            <div className="flex items-center space-x-2">
              {toastType === "success" ? (
                <svg className="h-5 w-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="h-5 w-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
              <span className="font-medium">{toastMessage}</span>
              <button
                onClick={() => setShowToast(false)}
                className="ml-4 text-white hover:text-gray-200"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div className="container mx-auto min-h-screen bg-white px-4 py-8 dark:bg-gray-900">
        <div className="mb-8">
          <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-white">
            Points Approval
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Review and approve points allocation requests
          </p>
        </div>

        <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-600 dark:bg-gray-700">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
              Points Allocation History
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Total: {totalItems} allocations
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <SortableTableHead 
                  sortKey="id" 
                  onSort={handleSort} 
                  getSortIcon={getSortIcon}
                >
                  ID
                </SortableTableHead>
                <SortableTableHead 
                  sortKey="amount" 
                  onSort={handleSort} 
                  getSortIcon={getSortIcon}
                >
                  Amount
                </SortableTableHead>
                <SortableTableHead 
                  sortKey="status" 
                  onSort={handleSort} 
                  getSortIcon={getSortIcon}
                >
                  Status
                </SortableTableHead>
                <TableHead>Comment</TableHead>
                <SortableTableHead 
                  sortKey="creatorName" 
                  onSort={handleSort} 
                  getSortIcon={getSortIcon}
                >
                  Created By
                </SortableTableHead>
                <SortableTableHead 
                  sortKey="userId" 
                  onSort={handleSort} 
                  getSortIcon={getSortIcon}
                >
                  User ID
                </SortableTableHead>
                <SortableTableHead 
                  sortKey="createdAt" 
                  onSort={handleSort} 
                  getSortIcon={getSortIcon}
                >
                  Date
                </SortableTableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAllocations.map((allocation) => (
                <TableRow key={allocation.id}>
                  <TableCell className="font-medium">#{allocation.id}</TableCell>
                  <TableCell className="font-semibold">
                    {formatAmount(allocation.amount)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusColor(allocation.status)}`}
                    >
                      {formatStatus(allocation.status)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="max-w-xs truncate" title={allocation.comment}>
                      {allocation.comment || "No comment"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{allocation.creatorName}</span>
                      <span className="text-xs text-gray-500">ID: {allocation.createdBy}</span>
                    </div>
                  </TableCell>
                  <TableCell>{allocation.userId}</TableCell>
                  <TableCell>{formatDate(allocation.createdAt)}</TableCell>
                  <TableCell>
                    {allocation.status === "PENDING" && (
                      <div className="flex gap-2">
                        {allocation.createdBy === currentUserId ? (
                          <span className="text-xs text-gray-500 italic">
                            Cannot approve own allocation
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() => handleAction(allocation, "APPROVED")}
                              disabled={actionLoading === allocation.id}
                              className="rounded bg-green-500 px-3 py-1 text-xs text-white hover:bg-green-600 disabled:opacity-50"
                            >
                              {actionLoading === allocation.id ? "..." : "Approve"}
                            </button>
                            <button
                              onClick={() => handleAction(allocation, "REJECT")}
                              disabled={actionLoading === allocation.id}
                              className="rounded bg-red-500 px-3 py-1 text-xs text-white hover:bg-red-600 disabled:opacity-50"
                            >
                              {actionLoading === allocation.id ? "..." : "Reject"}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {totalItems === 0 && (
            <div className="py-12 text-center">
              <p className="text-lg text-gray-500 dark:text-gray-400">
                No points allocations found
              </p>
            </div>
          )}

          {totalItems > 0 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              showInfo={true}
            />
          )}
        </div>
      </div>
    </>
  );
}
