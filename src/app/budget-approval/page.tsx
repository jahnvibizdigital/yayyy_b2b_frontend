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
import { getAllBudgetHistory, PaginatedBudgetHistoryResponse, approveBudget, BudgetApprovalRequest } from "@/lib/budgetApis";
import { fetchAllUsers, fetchUsers } from "@/lib/usersApi";
import { useState, useEffect } from "react";
import ExportModal from "./ExportModal";
import ColumnFilter from "@/components/ui/ColumnFilter";

interface BudgetAllocation {
  id: number;
  createdBy: number;
  managerId: number;
  amount: number;
  status: string;
  createdAt: string;
  comment: string;
  pendingApprovals: number;
  approvedBy?: number[];
  approverId1: number | null;
  approverId2: number | null;
}

export default function Page() {
  // Define columns for the table
  const columns = [
    { key: "id", label: "ID" },
    { key: "points", label: "Points" },
    { key: "status", label: "Status" },
    { key: "comment", label: "Comment" },
    { key: "createdBy", label: "Created By" },
    { key: "managerId", label: "Manager ID" },
    { key: "date", label: "Date" },
    { key: "actions", label: "Actions" },
  ];

  // Toggle column visibility
  const toggleColumnVisibility = (columnKey: string) => {
    if (columnKey in columnVisibility) {
      setColumnVisibility(prev => ({
        ...prev,
        [columnKey]: !prev[columnKey]
      }));
    }
  };

  const [allocations, setAllocations] = useState<BudgetAllocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [actionType, setActionType] = useState<"APPROVED" | "REJECT" | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [paginationResponse, setPaginationResponse] = useState<PaginatedBudgetHistoryResponse | null>(null);
  const [usersMap, setUsersMap] = useState<Record<number, { firstName: string; lastName: string }>>({});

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

  // Column visibility
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({
    id: true,
    points: true,
    status: true,
    comment: true,
    createdBy: true,
    managerId: true,
    date: true,
    actions: true,
  });

  // Export modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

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
    originalHandleSort(key as keyof BudgetAllocation);
  };

  const getSortIcon = (key: string) => {
    return originalGetSortIcon(key as keyof BudgetAllocation);
  };

  useEffect(() => {
    fetchAllocations();
    getCurrentUser();
    fetchUsersData();
  }, []);

  useEffect(() => {
    if (currentPage > 0) {
      fetchAllocations(currentPage - 1);
    }
  }, [currentPage]);

  const getCurrentUser = () => {
    const userId = localStorage.getItem("userId");
    if (userId) {
      setCurrentUserId(parseInt(userId));
    }
  };

  const showToastMessage = (message: string, type: "success" | "error") => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => {
      setShowToast(false);
    }, 4000);
  };

  const fetchAllocations = async (page: number = 0) => {
    try {
      setLoading(true);
      const response = await getAllBudgetHistory(page, itemsPerPage);
      setPaginationResponse(response);
      setAllocations(response.content || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      showToastMessage(errorMessage, "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchUsersData = async () => {
    const token = localStorage.getItem("accessToken") || "";
    try {
      const users = await fetchAllUsers();
      console.log("Fetched users:", users);
      const userMap: Record<number, { firstName: string; lastName: string }> = {};
      // @ts-ignore
      users.content.forEach(user => {
        userMap[user.id] = {
          firstName: user.firstName,
          lastName: user.lastName
        };
      });
      setUsersMap(userMap);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    }
  };

  const getUserName = (userId: number | null) => {
    if (!userId) return "N/A";
    const user = usersMap[userId];
    return user ? `${user.firstName} ${user.lastName}` : `User #${userId}`;
  };

  const handleAction = async (allocation: BudgetAllocation, action: "APPROVED" | "REJECT") => {
    try {
      setActionLoading(allocation.id);
      setActionType(action);

      const approvalData: BudgetApprovalRequest = {
        action: action,
        comment: action === "APPROVED" ? "Approved by manager" : "Rejected by manager"
      };

      await approveBudget(allocation.id, approvalData);

      showToastMessage(
        `Budget allocation #${allocation.id} ${action.toLowerCase()} successfully!`,
        "success"
      );

      // Refresh the data
      await fetchAllocations(currentPage - 1);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : `Failed to ${action.toLowerCase()} allocation`;
      setError(errorMessage);
      showToastMessage(errorMessage, "error");
    } finally {
      setActionLoading(null);
      setActionType(null);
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
      case "PARTIALLY_APPROVED":
        return "bg-blue-100 text-blue-800";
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

  // Use server-side pagination
  const totalPages = paginationResponse?.totalPages || 0;
  const totalItems = paginationResponse?.totalElements || 0;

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
            Budget Approval
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            Review and approve budget allocation requests
          </p>
        </div>

        {/* Date Filters and Action Buttons */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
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
            {/* Column Filter Button */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-transparent">Column</label>
              <ColumnFilter
                columns={columns}
                columnVisibility={columnVisibility}
                onToggleColumn={toggleColumnVisibility}
              />
            </div>

            {/* Export Button */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-transparent">Export</label>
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

        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => {
            setIsExportModalOpen(false);
            setExportError(null);
          }}
          startDate={startDate}
          endDate={endDate}
          columnVisibility={columnVisibility}
          onError={setExportError}
        />

        {exportError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
            {exportError}
          </div>
        )}

        <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="border-b border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-600 dark:bg-gray-700">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
              Budget Allocation History
            </h2>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              Total: {totalItems} allocations
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                {columnVisibility.id && (
                  <SortableTableHead 
                    sortKey="id" 
                    onSort={handleSort} 
                    getSortIcon={getSortIcon}
                  >
                    ID
                  </SortableTableHead>
                )}
                {columnVisibility.points && (
                  <SortableTableHead 
                    sortKey="amount" 
                    onSort={handleSort} 
                    getSortIcon={getSortIcon}
                  >
                    Points
                  </SortableTableHead>
                )}
                {columnVisibility.status && (
                  <SortableTableHead 
                    sortKey="status" 
                    onSort={handleSort} 
                    getSortIcon={getSortIcon}
                  >
                    Status
                  </SortableTableHead>
                )}
                {columnVisibility.comment && <TableHead>Comment</TableHead>}
                {columnVisibility.createdBy && (
                  <SortableTableHead 
                    sortKey="createdBy" 
                    onSort={handleSort} 
                    getSortIcon={getSortIcon}
                  >
                    Created By
                  </SortableTableHead>
                )}
                {columnVisibility.managerId && (
                  <SortableTableHead 
                    sortKey="managerId" 
                    onSort={handleSort} 
                    getSortIcon={getSortIcon}
                  >
                    Manager ID
                  </SortableTableHead>
                )}
                {columnVisibility.date && (
                  <SortableTableHead 
                    sortKey="createdAt" 
                    onSort={handleSort} 
                    getSortIcon={getSortIcon}
                  >
                    Date
                  </SortableTableHead>
                )}
                {columnVisibility.actions && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAllocations.map((allocation) => (
                <TableRow key={allocation.id}>
                  {columnVisibility.id && <TableCell className="font-medium">#{allocation.id}</TableCell>}
                  {columnVisibility.points && (
                    <TableCell className="font-semibold">
                      {formatAmount(allocation.amount)}
                    </TableCell>
                  )}
                  {columnVisibility.status && (
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusColor(allocation.status)}`}
                        >
                          {formatStatus(allocation.status)}
                        </span>
                        {(allocation.status === "PENDING" || allocation.status === "PARTIALLY_APPROVED") && (
                          <span className="text-xs text-gray-500">
                            {2 - allocation.pendingApprovals}/2 approvals received
                          </span>
                        )}
                      </div>
                    </TableCell>
                  )}
                  {columnVisibility.comment && (
                    <TableCell>
                      <div className="max-w-xs truncate" title={allocation.comment}>
                        {allocation.comment || "No comment"}
                      </div>
                    </TableCell>
                  )}
                  {columnVisibility.createdBy && (
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{getUserName(allocation.createdBy)}</span>
                        <span className="text-xs text-gray-500">ID: {allocation.createdBy}</span>
                      </div>
                    </TableCell>
                  )}
                  {columnVisibility.managerId && (
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{getUserName(allocation.managerId)}</span>
                        <span className="text-xs text-gray-500">ID: {allocation.managerId}</span>
                      </div>
                    </TableCell>
                  )}
                  {columnVisibility.date && <TableCell>{formatDate(allocation.createdAt)}</TableCell>}
                  {columnVisibility.actions && (
                    <TableCell>
                      {(allocation.status === "PENDING" || allocation.status === "PARTIALLY_APPROVED") && (
                        <div className="flex gap-2">
                          {allocation.createdBy === currentUserId ? (
                            <span className="text-xs text-gray-500 italic">
                              Cannot approve own allocation
                            </span>
                          ) : currentUserId && (allocation.approverId1 === currentUserId || allocation.approverId2 === currentUserId) ? (
                            <span className="text-xs text-gray-500 italic">
                              Already approved by you
                            </span>
                          ) : (
                            <>
                              <button
                                onClick={() => handleAction(allocation, "APPROVED")}
                                disabled={actionLoading === allocation.id || Boolean(currentUserId && (allocation.approverId1 === currentUserId || allocation.approverId2 === currentUserId))}
                                className="rounded bg-green-500 px-3 py-1 text-xs text-white hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                              >
                                {actionLoading === allocation.id && actionType === "APPROVED" ? (
                                  <>
                                    <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" className="opacity-25" />
                                      <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75" />
                                    </svg>
                                    Approving...
                                  </>
                                ) : (
                                  `Approve (${allocation.pendingApprovals} left)`
                                )}
                              </button>
                              <button
                                onClick={() => handleAction(allocation, "REJECT")}
                                disabled={actionLoading === allocation.id}
                                className="rounded bg-red-500 px-3 py-1 text-xs text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                              >
                                {actionLoading === allocation.id && actionType === "REJECT" ? (
                                  <>
                                    <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" className="opacity-25" />
                                      <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" className="opacity-75" />
                                    </svg>
                                    Rejecting...
                                  </>
                                ) : (
                                  "Reject"
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {allocations.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-lg text-gray-500 dark:text-gray-400">
                No budget allocations found
              </p>
            </div>
          )}

          {allocations.length > 0 && (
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
