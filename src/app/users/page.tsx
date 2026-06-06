"use client";
import React, { useState, useEffect } from "react";
import ExportModal from "./ExportModal";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Pagination from "@/components/ui/pagination";
import { cn } from "@/lib/utils";
import {
  fetchUsers,
  updateUserStatus,
  deleteUser,
  updateUser,
} from "@/lib/usersApi";
import { User } from "@/types/user"; // Adjust the path based on your project structure
import { users as mockUsers } from "@/mocks/users";
import UserModal from "@/app/users/UserModal";
import ColumnFilter from "@/components/ui/ColumnFilter";
import LoadingOverlay from "@/components/LoadingOverlay";
import ConfirmModal from "@/components/ConfirmModal";

import BulkUploadModal from "@/app/users/BulkUploadModal";
import { Upload } from "lucide-react";
import Toast from "@/components/Toast";

export default function Page() {
  const [search, setSearch] = useState("");

  // Date filters (copied from load money report)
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
  // Export modal state and logic
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  // For column selection, default all columns to true

  // Column definitions for easier management (like load money report)
  const columns = [
    { key: "id", label: "ID" },
    { key: "Name", label: "Name" },
    { key: "Email", label: "Email" },
    { key: "Phone", label: "Phone" },
    { key: "Role", label: "Role" },
    { key: "Designation", label: "Designation" },
    { key: "Department", label: "Department" },
    { key: "EmployeeID", label: "Employee ID" },
    { key: "managerId", label: "Manager ID" },
    { key: "managerName", label: "Manager Name" },
    { key: "DOB", label: "DOB" },
    { key: "DateOfJoining", label: "Date of Joining" },
    { key: "Gender", label: "Gender" },
    { key: "Status", label: "Status" },
  ];

  // Toggle column visibility (like load money report)
  const toggleColumnVisibility = (columnKey: string) => {
    if (columnKey in columnVisibility) {
      setColumnVisibility((prev) => ({
        ...prev,
        [columnKey]: !prev[columnKey as keyof typeof columnVisibility],
      }));
    }
  };
  const [columnVisibility, setColumnVisibility] = useState<
    Record<string, boolean>
  >({
    id: true,
    Name: true,
    Email: true,
    Phone: true,
    Role: true,
    Designation: true,
    Department: true,
    EmployeeID: true,
    managerId: true,
    managerName: true,
    DOB: true,
    DateOfJoining: true,
    Gender: true,
    Status: true,
  });
  // For export period, use date filters
  const exportStartDate = startDate;
  const exportEndDate = endDate;
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [newUser, setNewUser] = useState<User>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: null,
    employeeId: null,
    roles: [],
    status: "ACTIVE",
    department: null,
    gender: null,
    dateOfBirth: null,
    dateOfJoining: null,
    managerId: null,
    managerName: null,
  });
  const [users, setUsers] = useState<User[]>([]); // start with empty array
  const [loading, setLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<{
    [key: string]: boolean;
  }>({});
  const [deletingUser, setDeletingUser] = useState<{ [key: string]: boolean }>(
    {},
  );
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    userId: string | null;
    userName: string;
  }>({
    isOpen: false,
    userId: null,
    userName: "",
  });

  // Toast state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  const accessToken = localStorage.getItem("accessToken") || "";

  // Replace alert-based toast with proper toast
  const toast = ({
    title,
    description,
    variant,
  }: {
    title: string;
    description: string;
    variant?: string;
  }) => {
    setToastMessage(description);
    setToastType(variant === "destructive" ? "error" : "success");
    setShowToast(true);
  };

  // Helper function to extract error message from API response
  const extractErrorMessage = (err: any, defaultMessage: string): string => {
    // Check for structured error response with message field
    if (err?.response?.data?.message) {
      return err.response.data.message;
    }

    // Check for error field
    if (err?.response?.data?.error) {
      return err.response.data.error;
    }

    // Check for Error instance
    if (err instanceof Error) {
      return err.message;
    }

    // Return default message
    return defaultMessage;
  };

  // Status configuration
  const statusConfig = {
    PENDING: {
      label: "Pending",
      color:
        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400",
    },
    ACTIVE: {
      label: "Active",
      color:
        "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400",
    },
    INACTIVE: {
      label: "Inactive",
      color: "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400",
    },
  };

  // Add API pagination state
  const [apiPagination, setApiPagination] = useState({
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
  });

  // Pagination state - now for display only
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20; // Match API page size

  // Update user status using API function
  const handleUpdateUserStatus = async (userId: string, newStatus: string) => {
    setUpdatingStatus((prev) => ({ ...prev, [userId]: true }));

    try {
      await updateUserStatus(userId, newStatus, accessToken);

      // Update the user in the local state
      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.id === userId ? { ...user, status: newStatus as any } : user,
        ),
      );

      // Show success toast
      toast({
        title: "Success",
        description: `User status updated to ${newStatus.toLowerCase()}`,
        variant: "default",
      });
    } catch (err) {
      // Extract error message from API response
      const errorMessage = extractErrorMessage(
        err,
        "Failed to update user status",
      );

      // Show error toast
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // Delete user function
  const handleDeleteUser = async (userId: string) => {
    if (!userId) return;

    setDeletingUser((prev) => ({ ...prev, [userId]: true }));

    try {
      await deleteUser(userId, accessToken);

      // Remove the user from the local state
      setUsers((prevUsers) => prevUsers.filter((user) => user.id !== userId));

      // Close the modal
      setDeleteConfirmModal({ isOpen: false, userId: null, userName: "" });

      // Show success toast
      toast({
        title: "Success",
        description: "User deleted successfully",
        variant: "default",
      });
    } catch (err) {
      // Extract error message from API response
      const errorMessage = extractErrorMessage(err, "Failed to delete user");

      // Show error toast
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setDeletingUser((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // Open delete confirmation modal
  const openDeleteConfirmation = (user: User) => {
    const userName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
    setDeleteConfirmModal({
      isOpen: true,
      userId: user.id || null,
      userName: userName || user.email || "this user",
    });
  };

  // Close delete confirmation modal
  const closeDeleteConfirmation = () => {
    setDeleteConfirmModal({ isOpen: false, userId: null, userName: "" });
  };

  // Edit user function
  const handleEditUser = async (userId: string, userData: User) => {
    try {
      const updatedUser = await updateUser(userId, userData, accessToken);

      // Update the user in the local state
      setUsers((prevUsers) =>
        prevUsers.map((user) => (user.id === userId ? updatedUser : user)),
      );

      toast({
        title: "Success",
        description: "User updated successfully",
        variant: "default",
      });
      return updatedUser;
    } catch (err) {
      // Extract error message from API response
      const errorMessage = extractErrorMessage(err, "Failed to update user");

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      throw err;
    }
  };

  // Open edit modal
  const openEditModal = (user: User) => {
    setNewUser({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      email: user.email || "",
      phone: user.phone || "",
      designation: user.designation,
      employeeId: user.employeeId,
      roles: user.roles ? [...user.roles] : [],
      status: user.status || "ACTIVE",
      department: user.department,
      dateOfBirth: user.dateOfBirth,
      dateOfJoining: user.dateOfJoining,
      gender: user.gender,
      managerId: user.managerId,
      managerName: user.managerName,
    });
    setEditingUserId(user.id || null);
    setIsEditMode(true);
    setShowModal(true);
    // Prevent body scroll
    document.body.style.overflow = "hidden";
  };

  // Close modal and reset states
  const closeModal = () => {
    setShowModal(false);
    setIsEditMode(false);
    setEditingUserId(null);
    setNewUser({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      designation: null,
      employeeId: null,
      roles: [],
      status: "ACTIVE",
      department: null,
      dateOfJoining: null,
      dateOfBirth: null,
      gender: null,
      managerId: null,
      managerName: null,
    });
    // Re-enable body scroll
    document.body.style.overflow = "unset";
  };

  // Status dropdown component
  const StatusDropdown = ({ user }: { user: User }) => {
    const [isOpen, setIsOpen] = useState(false);
    const currentStatus = user.status || "ACTIVE";
    const isUpdating = updatingStatus[user.id || ""] || false;
    const isPending = (currentStatus as string) === "PENDING";
    const canToggle =
      currentStatus === "ACTIVE" || currentStatus === "INACTIVE";

    const handleStatusToggle = () => {
      if (!canToggle || !user.id || isUpdating) return;

      const newStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";
      handleUpdateUserStatus(user.id, newStatus);
    };

    return (
      <div className="relative">
        <button
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
            statusConfig[currentStatus as keyof typeof statusConfig]?.color
          } ${
            isUpdating || isPending
              ? "cursor-not-allowed opacity-50"
              : canToggle
                ? "cursor-pointer hover:opacity-80"
                : "cursor-default"
          }`}
          onClick={canToggle && !isUpdating ? handleStatusToggle : undefined}
          disabled={isUpdating || isPending}
          title={
            isPending
              ? "Pending status cannot be changed"
              : canToggle
                ? `Click to change to ${currentStatus === "ACTIVE" ? "Inactive" : "Active"}`
                : ""
          }
        >
          {isUpdating ? (
            <LoadingOverlay message="Updating..." />
          ) : (
            <>
              {statusConfig[currentStatus as keyof typeof statusConfig]
                ?.label || currentStatus}
              {canToggle && !isUpdating && (
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24">
                  <path
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 9l4-4 4 4m0 6l-4 4-4-4"
                  />
                </svg>
              )}
            </>
          )}
        </button>
      </div>
    );
  };

  useEffect(() => {
    setLoading(true);

    // Calculate API page (0-based) from current page (1-based)
    const apiPage = currentPage - 1;

    fetchUsers(accessToken, apiPage, itemsPerPage)
      .then((data) => {
        if (data && typeof data === "object" && "content" in data) {
          // Handle paginated response
          const paginatedData = data as any; // Type assertion for paginated response
          setUsers(
            Array.isArray(paginatedData.content) ? paginatedData.content : [],
          );
          setApiPagination({
            page: paginatedData.page || 0,
            size: paginatedData.size || 10,
            totalElements: paginatedData.totalElements || 0,
            totalPages: paginatedData.totalPages || 0,
          });
        } else {
          // Handle legacy response or array
          setUsers(data || []);
          setApiPagination({
            page: 0,
            size: (data || []).length,
            totalElements: (data || []).length,
            totalPages: 1,
          });
        }
      })
      .catch((err) => {
        const errorMessage = extractErrorMessage(
          err,
          "Failed to fetch users, using mock data.",
        );
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
        setUsers(
          mockUsers.map((user) => ({
            ...user,
            roles: user.role || [],
            dateOfBirth: user.dob,
            managerName: null,
          })) as User[],
        );
        setApiPagination({
          page: 0,
          size: mockUsers.length,
          totalElements: mockUsers.length,
          totalPages: 1,
        });
      })
      .finally(() => setLoading(false));
  }, [accessToken, currentPage]); // Only API pagination triggers new fetch

  // Client-side filtering on current page data
  const filteredUsers = users.filter((user) => {
    // Search filter
    if (search) {
      const searchLower = search.toLowerCase();
      const fullName =
        `${user.firstName ?? ""} ${user.lastName ?? ""}`.toLowerCase();
      const email = (user.email ?? "").toLowerCase();
      const phone = (user.phone ?? "").toLowerCase();
      const roles = (user.roles || []).join(" ").toLowerCase();

      const matchesSearch =
        fullName.includes(searchLower) ||
        email.includes(searchLower) ||
        phone.includes(searchLower) ||
        roles.includes(searchLower);

      if (!matchesSearch) return false;
    }

    // Role filter
    if (roleFilter && !(user.roles || []).includes(roleFilter)) {
      return false;
    }

    // Status filter
    if (statusFilter && user.status !== statusFilter) {
      return false;
    }

    return true;
  });

  // Update pagination calculations to use filtered data
  const totalPages = apiPagination.totalPages;
  const currentUsers = filteredUsers; // Use filtered results

  const handleUserSave = async (savedUser: User) => {
    try {
      if (isEditMode && editingUserId) {
        // Edit existing user
        await handleEditUser(editingUserId, savedUser);
      } else {
        // Add new user (existing logic)
        setUsers((prevUsers) => [...prevUsers, { ...savedUser }]);
      }

      // Reset form and close modal
      closeModal();
    } catch (err) {
      // Error is already handled in handleEditUser
      console.error("Failed to save user:", err);
    }
  };

  const [isBulkUploadModalOpen, setIsBulkUploadModalOpen] = useState(false);
  const tenantId = localStorage.getItem("tenantId");

  return (
    <>
      {/* Toast Notification */}
      <Toast
        show={showToast}
        message={toastMessage}
        type={toastType}
        onClose={() => setShowToast(false)}
      />

      <Breadcrumb pageName="Add/Manage Users" />
      {/* Add User Modal */}
      <UserModal
        open={showModal}
        onClose={closeModal}
        user={newUser}
        setUser={(user) => setNewUser(user)}
        onSave={handleUserSave}
        accessToken={accessToken}
        isEditMode={isEditMode}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirmModal.isOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={() =>
          deleteConfirmModal.userId &&
          handleDeleteUser(deleteConfirmModal.userId)
        }
        title="Delete User"
        message={
          <>
            Are you sure you want to delete ,
            <strong>{deleteConfirmModal.userName}</strong>? You can recover a
            deleted user within 30 days if the deletion was accidental. This
            action cannot be undone and will permanently remove all user data.
          </>
        }
        confirmText="Delete User"
        cancelText="Cancel"
        type="danger"
        isLoading={
          deleteConfirmModal.userId
            ? deletingUser[deleteConfirmModal.userId] || false
            : false
        }
      />

      <BulkUploadModal
        isOpen={isBulkUploadModalOpen}
        onClose={() => setIsBulkUploadModalOpen(false)}
        tenantId={tenantId ? Number(tenantId) : 0}
      />

      <div
        className={cn(
          "grid rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        )}
      >
        <h2 className="mb-4 text-body-2xlg font-bold text-dark dark:text-white">
          Users
        </h2>
        <div className="w-full overflow-x-auto">
          {/* Modern Controls Section */}
          <div className="mb-6">
            {/* Header with Title and Action Buttons */}
            <div className="mb-4 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-semibold text-dark dark:text-white">
                  Manage Team Members
                </h3>
                <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                  {apiPagination.totalElements} total users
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
                    columnVisibility={
                      columnVisibility as Record<string, boolean>
                    }
                    onToggleColumn={toggleColumnVisibility}
                  />
                </div>

                {/* Bulk Upload Button */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">
                    Upload
                  </label>
                  <button
                    onClick={() => setIsBulkUploadModalOpen(true)}
                    className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:from-blue-700 hover:to-blue-800 focus:ring-2 focus:ring-blue-600/20"
                  >
                    <Upload
                      size={16}
                      className="transition-transform group-hover:scale-110"
                    />
                    <span>Bulk Upload</span>
                  </button>
                </div>

                {/* Add User Button */}
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-transparent">
                    Add
                  </label>
                  <button
                    className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg bg-gradient-to-r from-primary to-primary/90 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:from-primary/90 hover:to-primary focus:ring-2 focus:ring-primary/20"
                    onClick={() => {
                      setIsEditMode(false);
                      setEditingUserId(null);
                      setNewUser({
                        firstName: "",
                        lastName: "",
                        email: "",
                        phone: "",
                        designation: null,
                        employeeId: null,
                        roles: [],
                        status: "ACTIVE",
                        department: null,
                        dateOfJoining: null,
                        dateOfBirth: null,
                        gender: null,
                        managerId: null,
                        managerName: null,
                      });
                      setShowModal(true);
                      document.body.style.overflow = "hidden";
                    }}
                  >
                    <svg
                      width="16"
                      height="16"
                      fill="none"
                      viewBox="0 0 24 24"
                      className="transition-transform group-hover:rotate-90"
                    >
                      <path
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 5v14M5 12h14"
                      />
                    </svg>
                    <span>Add User</span>
                  </button>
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
              startDate={exportStartDate}
              endDate={exportEndDate}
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
                    placeholder="Search users..."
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
                      <svg
                        width="14"
                        height="14"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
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

                  {/* Status Filter */}
                  <div className="relative">
                    <select
                      className="appearance-none rounded-lg border-0 bg-white px-4 py-2.5 pr-10 text-sm font-medium ring-1 ring-gray-300 transition-all focus:ring-2 focus:ring-primary dark:bg-gray-900 dark:ring-gray-600 dark:focus:ring-primary"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="">All Status</option>
                      <option value="PENDING">Pending</option>
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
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
                  {(search || roleFilter || statusFilter) && (
                    <button
                      onClick={() => {
                        setSearch("");
                        setRoleFilter("");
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
          {Object.values(deletingUser).some(Boolean) && (
            <LoadingOverlay message="🗑️ Deleting user..." />
          )}

          <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800 whitespace-nowrap">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                  {columns.map(
                    (col) =>
                      columnVisibility[col.key] && (
                        <TableHead
                          key={col.key}
                          className={
                            col.key === "name"
                              ? "h-12 px-4 text-left font-semibold text-dark dark:text-white"
                              : "h-12 px-4 text-center font-semibold text-dark dark:text-white"
                          }
                        >
                          {col.label}
                        </TableHead>
                      ),
                  )}
                  <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentUsers.map((user, idx) => (
                  <TableRow
                    className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                    key={user.email || idx}
                  >
                    {columns.map((col) => {
                      if (!columnVisibility[col.key]) return null;
                      switch (col.key) {
                        case "id":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.id ?? "-"}
                            </TableCell>
                          );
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
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.email}
                            </TableCell>
                          );
                        case "Phone":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.phone}
                            </TableCell>
                          );
                        case "Role":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center"
                            >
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
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.designation ?? "-"}
                            </TableCell>
                          );
                        case "Department":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.department ?? "-"}
                            </TableCell>
                          );
                        case "EmployeeID":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.employeeId ?? "-"}
                            </TableCell>
                          );
                        case "DOB":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.dateOfBirth
                                ? new Date(
                                    user.dateOfBirth,
                                  ).toLocaleDateString()
                                : "-"}
                            </TableCell>
                          );
                        case "DateOfJoining":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.dateOfJoining
                                ? new Date(
                                    user.dateOfJoining,
                                  ).toLocaleDateString()
                                : "-"}
                            </TableCell>
                          );
                        case "Gender":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.gender ?? "-"}
                            </TableCell>
                          );
                        case "Status":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center"
                            >
                              <StatusDropdown user={user} />
                            </TableCell>
                          );
                        case "managerId":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.managerId ?? "-"}
                            </TableCell>
                          );
                        case "managerName":
                          return (
                            <TableCell
                              key={col.key}
                              className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300"
                            >
                              {user.managerName ?? "-"}
                            </TableCell>
                          );
                        default:
                          return null;
                      }
                    })}
                    {/* Actions column always at the end for table only */}
                    <TableCell className="h-14 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 transition-colors duration-150 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                          title="Edit"
                          onClick={() => openEditModal(user)}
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
                              d="M16.862 5.487a2.06 2.06 0 0 1 2.915 2.915l-9.193 9.193a2 2 0 0 1-.878.51l-3.07.878.878-3.07a2 2 0 0 1 .51-.878l9.193-9.193z"
                            />
                          </svg>
                        </button>
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 transition-colors duration-150 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                          title="Delete"
                          onClick={() => openDeleteConfirmation(user)}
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
                              d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6m3 10v-6m4 6v-6"
                            />
                          </svg>
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Component */}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={apiPagination.totalElements}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            showInfo={true}
            maxVisiblePages={5}
          />
        </div>
      </div>
    </>
  );
}
