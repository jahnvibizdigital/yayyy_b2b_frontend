"use client";

import React, { useState, useEffect, useMemo } from "react";
import ExportModal from "./ExportModal";
import { exportDeletedUsersReport } from "@/lib/reportsApi";
import ColumnFilter from "@/components/ui/ColumnFilter";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { fetchDeletedUsers, restoreUser } from "@/lib/usersApi";
import { User } from "@/types/user";
import { users as mockUsers } from "@/mocks/users";
import LoadingOverlay from "@/components/LoadingOverlay";
import ConfirmModal from "@/components/ConfirmModal";

import BulkUploadModal from "@/app/users/BulkUploadModal";
import Pagination from "@/components/ui/pagination";


export default function Page() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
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
  // Column definitions for easier management
  const columns = [
    { key: "Name", label: "Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    { key: "Role", label: "Role" },
    { key: "Designation", label: "Designation" },
    { key: "Department", label: "Department" },
    { key: "EmployeeID", label: "Employee ID" },
    { key: "Status", label: "Status" },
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
  const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({
    Name: true,
    Email: true,
    Phone: true,
    Role: true,
    Designation: true,
    Department: true,
    EmployeeID: true,
    Status: true,
  });
  // Updated pagination state for server-side pagination
  const [currentPage, setCurrentPage] = useState(0); // 0-based
  const [pageSize, setPageSize] = useState(20);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [users, setUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoringUser, setRestoringUser] = useState<{ [key: string]: boolean }>({});
  const [restoreConfirmModal, setRestoreConfirmModal] = useState<{
    isOpen: boolean;
    userId: string | null;
    userName: string;
  }>({
    isOpen: false,
    userId: null,
    userName: "",
  });

  // Replace with your real access token logic
  const accessToken = localStorage.getItem("accessToken") || "";

  // Restore user function
  const handleRestoreUser = async (userId: string) => {
    if (!userId) return;

    setRestoringUser((prev) => ({ ...prev, [userId]: true }));
    setError(null);

    try {
      await restoreUser(userId, accessToken);

      // Close the modal first
      setRestoreConfirmModal({ isOpen: false, userId: null, userName: "" });

      // Refresh the user list with current pagination
      const data = await fetchDeletedUsers(accessToken, currentPage, pageSize);
      
      if (data) {
        if (Array.isArray(data)) {
          setAllUsers(data);
          setTotalElements(data.length);
          setTotalPages(1);
        } else {
          setAllUsers((data as any).content || []);
          setTotalElements((data as any).totalElements || 0);
          setTotalPages((data as any).totalPages || 0);
          
          // If current page is empty and not the first page, go to previous page
          // @ts-ignore
          if ((data.content || []).length === 0 && currentPage > 0) {
            setCurrentPage(currentPage - 1);
          }
        }
      }
    } catch (err) {
      setError(
        `Failed to restore user: ${err instanceof Error ? err.message : "Unknown error"}`,
      );
    } finally {
      setRestoringUser((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // Open restore confirmation modal
  const openRestoreConfirmation = (user: User) => {
    const userName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
    setRestoreConfirmModal({
      isOpen: true,
      userId: user.id || null,
      userName: userName || user.email || "this user",
    });
  };

  // Close restore confirmation modal
  const closeRestoreConfirmation = () => {
    setRestoreConfirmModal({ isOpen: false, userId: null, userName: "" });
  };

  // Client-side filtering
  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      const name = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
      const userRoles: string[] = Array.isArray(user.roles)
        ? user.roles
        : user.roles
        ? [user.roles as any]
        : [];
      // Search filter
      const matchesSearch =
        search === "" ||
        name.toLowerCase().includes(search.toLowerCase()) ||
        userRoles.some((role: string) => role.toLowerCase().includes(search.toLowerCase())) ||
        (user.email ?? "").toLowerCase().includes(search.toLowerCase());
      // Role filter
      const matchesRole = roleFilter ? userRoles.includes(roleFilter as any) : true;
      // Date filter (if user.dateOfJoining exists)
      let matchesDate = true;
      if (user.dateOfJoining) {
        const doj = new Date(user.dateOfJoining).toISOString().split('T')[0];
        matchesDate = doj >= startDate && doj <= endDate;
      }
      return matchesSearch && matchesRole && matchesDate;
    });
  }, [allUsers, search, roleFilter, startDate, endDate]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchDeletedUsers(accessToken, currentPage, pageSize)
      .then((data: any) => {
        if (data) {
          // Check if data has pagination properties (API response) or is just an array
          if (Array.isArray(data)) {
            setAllUsers(data);
            setTotalElements(data.length);
            setTotalPages(1);
          } else {
            setAllUsers((data as any).content || []);
            setTotalElements((data as any).totalElements || 0);
            setTotalPages((data as any).totalPages || 0);
          }
        }
      })
      .catch(() => {
        setError("Failed to fetch users, using mock data.");
        // For mock data, simulate pagination
        const startIndex = currentPage * pageSize;
        const endIndex = startIndex + pageSize;
        const paginatedMockUsers = mockUsers.slice(startIndex, endIndex);
        
        setAllUsers(paginatedMockUsers.map(user => ({
          ...user,
          roles: user.role || [],
          dateOfBirth: user.dob,
        })) as User[]);
        setTotalElements(mockUsers.length);
        setTotalPages(Math.ceil(mockUsers.length / pageSize));
      })
      .finally(() => setLoading(false));
  }, [accessToken, currentPage, pageSize]);

  // Update users when allUsers or filters change
  useEffect(() => {
    setUsers(filteredUsers);
  }, [filteredUsers]);

  // Handle page change (convert to 0-based for API)
  const handlePageChange = (page: number) => {
    setCurrentPage(page - 1); // Convert 1-based UI to 0-based API
  };

  // Export handler using deleted users API
  const handleExportToExcel = async () => {
    try {
      const selectedColumns = Object.keys(columnVisibility).filter(key => columnVisibility[key]);
      await exportDeletedUsersReport("csv", startDate, endDate, selectedColumns);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Failed to export deleted users");
    }
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  // State for ExportModal open/close
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  // Optionally, you can add export error state if needed
  const [exportError, setExportError] = useState<string | null>(null);
  const tenantId = localStorage.getItem("tenantId") || "0";

  return (
    <>
      <Breadcrumb pageName="Deleted Users" />
      {/* Restore Confirmation Modal */}
      <ConfirmModal
        isOpen={restoreConfirmModal.isOpen}
        onClose={closeRestoreConfirmation}
        onConfirm={() =>
          restoreConfirmModal.userId &&
          handleRestoreUser(restoreConfirmModal.userId)
        }
        title="Restore User"
        message={
          <>
            Are you sure you want to restore{" "}
            <strong>{restoreConfirmModal.userName}</strong>? This will
            reactivate the user account.
          </>
        }
        confirmText="Restore User"
        cancelText="Cancel"
        type="info"
        isLoading={
          restoreConfirmModal.userId
            ? restoringUser[restoreConfirmModal.userId] || false
            : false
        }
      />
      <BulkUploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        tenantId={tenantId ? Number(tenantId) : 0}
      />
      {/* ExportModal and ColumnFilter are rendered in the header below */}
      <div
        className={cn(
          "grid rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        )}
      >
        <h2 className="mb-4 text-body-2xlg font-bold text-dark dark:text-white">
          Deleted Users
        </h2>
        <div className="w-full overflow-x-auto">
          {/* Modern Controls Section */}
          <div className="mb-6">
            {/* Header with Title and Action Buttons */}
            <div className="mb-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-semibold text-dark dark:text-white">
                  Manage Deleted Users
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {totalElements} total deleted users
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
                    columnVisibility={columnVisibility as Record<string, boolean>}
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

            <ExportModal
              isOpen={isExportModalOpen}
              onClose={() => setIsExportModalOpen(false)}
              startDate={startDate}
              endDate={endDate}
              columnVisibility={columnVisibility as Record<string, boolean>}
              onError={setExportError}
            />
            {/* Filters Card */}
            <div className="rounded-xl border border-gray-200 bg-gradient-to-br from-gray-50 to-white p-4 shadow-sm dark:border-gray-700 dark:from-gray-800 dark:to-gray-800/50">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
                {/* Search - Full width on mobile, flex on desktop */}
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="Search deleted users..."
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
                  {/* Role Filter */}
                  <div className="relative">
                    <select
                      className="appearance-none rounded-lg border-0 bg-white px-4 py-2.5 pr-10 text-sm font-medium ring-1 ring-gray-300 transition-all focus:ring-2 focus:ring-primary dark:bg-gray-900 dark:ring-gray-600 dark:focus:ring-primary"
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                    >
                      <option value="">All Roles</option>
                      <option value="CLIENT_ADMIN">Client Admin</option>
                      <option value="MANAGER">Manager</option>
                      <option value="USER">User</option>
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
                  {(search || roleFilter) && (
                    <button
                      onClick={() => {
                        setSearch("");
                        setRoleFilter("");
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
          {/* Loading overlay for restore operations */}
          {Object.values(restoringUser).some(Boolean) && (
            <LoadingOverlay message="🔄 Restoring user..." />
          )}
          <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 whitespace-nowrap">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                  {columns.map(col => (
                    columnVisibility[col.key] && (
                      <TableHead
                        key={col.key}
                        className={
                          col.key === 'Name'
                            ? 'h-12 px-4 text-left font-semibold text-dark dark:text-white'
                            : 'h-12 px-4 text-center font-semibold text-dark dark:text-white'
                        }
                      >
                        {col.label}
                      </TableHead>
                    )
                  ))}
                  <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user, idx) => (
                  <TableRow
                    className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                    key={user.email || idx}
                  >
                    {columns.map((col) => {
                      if (!columnVisibility[col.key]) return null;
                      switch (col.key) {
                        case "Name":
                          return (
                            <TableCell key={col.key} className="h-14 px-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-medium text-primary">
                                  {`${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase()}
                                </div>
                                <div className="font-medium text-dark dark:text-white">
                                  {`${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()}
                                </div>
                              </div>
                            </TableCell>
                          );
                        case "Email":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                              {user.email}
                            </TableCell>
                          );
                        case "Phone":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                              {user.phone}
                            </TableCell>
                          );
                        case "Role":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center">
                              <div className="flex flex-wrap justify-center gap-1">
                                {(user.roles || []).length > 0 ? (
                                  (user.roles || []).map((role, roleIdx) => (
                                    <span
                                      key={roleIdx}
                                      className="inline-flex rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                                    >
                                      {role === "CLIENT_ADMIN"
                                        ? "Client Admin"
                                        : role === "MANAGER"
                                        ? "Manager"
                                        : role === "USER"
                                        ? "User"
                                        : role}
                                    </span>
                                  ))
                                ) : (
                                  <span className="inline-flex rounded-md bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 dark:bg-gray-900/20 dark:text-gray-400">
                                    No roles assigned
                                  </span>
                                )}
                              </div>
                            </TableCell>
                          );
                        case "Designation":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                              {user.designation ?? "-"}
                            </TableCell>
                          );
                        case "Department":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                              {user.department ?? "-"}
                            </TableCell>
                          );
                        case "EmployeeID":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                              {user.employeeId ?? "-"}
                            </TableCell>
                          );
                        case "Status":
                          return (
                            <TableCell key={col.key} className="h-14 px-4 text-center">
                              <div className="rounded-3xl bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400">
                                {user.status ?? "-"}
                              </div>
                            </TableCell>
                          );
                        default:
                          return null;
                      }
                    })}
                    {/* Actions column always at the end for table only */}
                    <TableCell className="h-14 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 transition-colors duration-150 hover:bg-green-50 hover:text-green-600 dark:text-gray-400 dark:hover:bg-green-900/20 dark:hover:text-green-400"
                          title="Restore"
                          onClick={() => openRestoreConfirmation(user)}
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
                              d="M5 12a9 9 0 1 1 9-9 8.97 8.97 0 0 0-9 9zM10 16l-6-6 6-6"
                            />
                          </svg>
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {users.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={columns.length + 1} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <svg
                          width="48"
                          height="48"
                          fill="none"
                          viewBox="0 0 24 24"
                          className="text-gray-400"
                        >
                          <path
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2z"
                          />
                        </svg>
                        <p className="text-gray-500 dark:text-gray-400">
                          No deleted users found
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {/* Updated Pagination Component */}
          {totalPages > 1 && (
            <div className="mt-6">
              <Pagination
                currentPage={currentPage + 1} // Convert 0-based to 1-based for UI
                totalPages={totalPages}
                totalItems={totalElements}
                itemsPerPage={pageSize}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
