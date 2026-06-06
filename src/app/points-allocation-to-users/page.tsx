"use client";
import React, { useState, useEffect, useRef } from "react";
import ExportModal from "./ExportModal";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { API_BASE_URL } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";
import { fetchAllUsers, fetchUsers } from "@/lib/usersApi";
import {
  fetchPointsHistory,
  uploadCsvPointsAllocation,
} from "@/lib/pointAllocationApis";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Pagination from "@/components/ui/pagination";

interface PointsAllocationData {
  userIds: number[];
  amount: number;
  comment: string;
}

interface TeamMember {
  id: number;
  fullName: string;
}

interface PointsHistoryItem {
  id: number;
  createdBy: number;
  creatorName: string;
  userId: number;
  amount: number;
  status: string;
  createdAt: string;
  comment: string;
}

interface PointsHistoryResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: PointsHistoryItem[];
}

export default function Page() {
  // Export modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  // No column filter for export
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
    // ...existing code...

    // Date filter UI (add this to your render/return block where you want the filters to appear)
    // Example placement: above the table or list
    //
    // <div className="flex flex-wrap gap-4 items-center mb-4">
    //   <div className="flex flex-col gap-1">
    //     <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Start Date</label>
    //     <input
    //       type="date"
    //       value={startDate}
    //       max={endDate}
    //       onChange={e => {
    //         const newStart = e.target.value;
    //         setStartDate(newStart);
    //         if (newStart > endDate) setEndDate(newStart);
    //       }}
    //       className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
    //     />
    //   </div>
    //   <div className="flex flex-col gap-1">
    //     <label className="text-sm font-medium text-gray-700 dark:text-gray-300">End Date</label>
    //     <input
    //       type="date"
    //       value={endDate}
    //       min={startDate}
    //       onChange={e => {
    //         const newEnd = e.target.value;
    //         setEndDate(newEnd);
    //         if (newEnd < startDate) setStartDate(newEnd);
    //       }}
    //       className="rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
    //     />
    //   </div>
    // </div>
  const { accessToken } = useAuth();
  const [formData, setFormData] = useState<PointsAllocationData>({
    userIds: [],
    amount: 0,
    comment: "",
  });
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loadingTeamMembers, setLoadingTeamMembers] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [pointsHistory, setPointsHistory] = useState<PointsHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isClientAdmin, setIsClientAdmin] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [loadingCsv, setLoadingCsv] = useState(false);
  const [csvMessage, setCsvMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [historyCurrentPage, setHistoryCurrentPage] = useState(0);
  const historyItemsPerPage = 10;
  const [historyTotalPages, setHistoryTotalPages] = useState(0);
  const [historyTotalElements, setHistoryTotalElements] = useState(0);

  useEffect(() => {
    const loadTeamMembers = async () => {
      try {
        const token = accessToken || localStorage.getItem("accessToken") || "";

        // Get active role from localStorage
        const activeRoleRaw = localStorage.getItem("activeRole");

        // Remove quotes if they exist in the stored value
        const activeRole = activeRoleRaw?.replace(/^"|"$/g, "").trim();

        const isAdmin = activeRole === "CLIENT_ADMIN";
        const isManager = activeRole === "MANAGER";
        setIsClientAdmin(isAdmin);
        let members;
        if (isAdmin) {
          // For client admin, fetch all users
          const clientAdminResponse = await fetchAllUsers();
          // Transform the response to match expected format
          // @ts-ignore
          members = clientAdminResponse.content.map((user) => ({
            id: user.id,
            fullName: `${user.firstName}${user.lastName ? " " + user.lastName : ""}`,
          }));
        } else if (isManager) {
          // For managers, fetch team members as before
          const response = await fetch(
            `${API_BASE_URL}/api/v1/users/team-members`,
            {
              method: "GET",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (!response.ok) {
            throw new Error(
              `Failed to fetch team members: ${response.statusText}`,
            );
          }

          members = await response.json();
        } else {
          // For regular users, no team members
          members = [];
        }

        setTeamMembers(members);
      } catch (error) {
        console.error("Failed to fetch team members:", error);
        setMessage({ type: "error", text: "Failed to load team members" });
      } finally {
        setLoadingTeamMembers(false);
      }
    };

    const loadPointsHistory = async () => {
      setLoadingHistory(true);
      try {
        const token = accessToken || localStorage.getItem("accessToken") || "";
        const managerId = localStorage.getItem("userId") || "";

        const response = await fetchPointsHistory(
          token,
          managerId,
          historyCurrentPage,
          historyItemsPerPage,
        );
        setPointsHistory(response.content);
        setHistoryTotalPages(response.totalPages);
        setHistoryTotalElements(response.totalElements);
      } catch (error) {
        console.error("Failed to fetch points history:", error);
        setMessage({
          type: "error",
          text:
            error instanceof Error
              ? error.message
              : "Failed to fetch points history",
        });
      } finally {
        setLoadingHistory(false);
      }
    };

    loadTeamMembers();
    loadPointsHistory();
  }, [accessToken, historyCurrentPage]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "amount" ? Number(value) : value,
    }));
  };

  const handleUserSelection = (userId: number) => {
    setFormData((prev) => ({
      ...prev,
      userIds: prev.userIds.includes(userId)
        ? prev.userIds.filter((id) => id !== userId)
        : [...prev.userIds, userId],
    }));
  };

  const allocatePoints = async (data: PointsAllocationData) => {
    const token = accessToken || localStorage.getItem("accessToken") || "";

    const response = await fetch(
      `${API_BASE_URL}/api/v1/allocate-points/allocate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to allocate points: ${response.statusText}`);
    }

    return response.json();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (formData.userIds.length === 0) {
      setMessage({
        type: "error",
        text: "Please select at least one team member",
      });
      setLoading(false);
      return;
    }

    try {
      await allocatePoints(formData);
      setMessage({ type: "success", text: "Points allocated successfully!" });
      setFormData({ userIds: [], amount: 0, comment: "" });

      // Refresh history after allocation
      const refreshToken =
        accessToken || localStorage.getItem("accessToken") || "";
      const managerId = localStorage.getItem("userId") || "";
      const response = await fetchPointsHistory(
        refreshToken,
        managerId,
        historyCurrentPage,
        historyItemsPerPage,
      );
      setPointsHistory(response.content);
      setHistoryTotalPages(response.totalPages);
      setHistoryTotalElements(response.totalElements);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error ? error.message : "Failed to allocate points",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setCsvFile(file);
      setCsvMessage(null);
    } else {
      setCsvMessage({ type: "error", text: "Please select a valid CSV file" });
      setCsvFile(null);
    }
  };

  const handleCsvUpload = async () => {
    if (!csvFile) {
      setCsvMessage({
        type: "error",
        text: "Please select a CSV file to upload",
      });
      return;
    }

    setLoadingCsv(true);
    setCsvMessage(null);

    try {
      const uploadToken =
        accessToken || localStorage.getItem("accessToken") || "";

      const result = await uploadCsvPointsAllocation(uploadToken, csvFile);

      // Process the response to show detailed feedback
      if (Array.isArray(result)) {
        const successCount = result.filter((item) => item.success).length;
        const failedEntries = result.filter((item) => !item.success);

        if (failedEntries.length > 0) {
          // Show detailed error message for failed entries with user-friendly messages
          const failedDetails = failedEntries
            .map((entry) => {
              let userFriendlyMessage = entry.message;

              // Convert technical error messages to user-friendly ones
              if (entry.message === "USER_NOT_ACTIVE") {
                userFriendlyMessage = "This user is not active";
              } else if (entry.message === "USER_NOT_FOUND") {
                userFriendlyMessage = "User not found";
              } else if (entry.message === "INVALID_POINTS") {
                userFriendlyMessage = "Invalid points value";
              } else if (entry.message === "INSUFFICIENT_BUDGET") {
                userFriendlyMessage = "Insufficient budget";
              }

              return `${entry.email}: ${userFriendlyMessage}`;
            })
            .join(", ");

          console.log("Failed Details:", failedDetails);
          if (successCount > 0) {
            setCsvMessage({
              type: "success",
              text: `Successfully processed ${successCount} entries. Failed entries: ${failedDetails}`,
            });
          } else {
            setCsvMessage({
              type: "error",
              text: `All entries failed. Details: ${failedDetails}`,
            });
          }
        } else {
          setCsvMessage({
            type: "success",
            text: `Successfully processed all ${successCount} entries from CSV file!`,
          });
        }
      } else {
        setCsvMessage({
          type: "success",
          text: `Successfully processed CSV file! Points allocated to users.`,
        });
      }

      // Reset CSV form
      setCsvFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Refresh history
      const historyToken =
        accessToken || localStorage.getItem("accessToken") || "";
      const managerId = localStorage.getItem("userId") || "";
      const response = await fetchPointsHistory(
        historyToken,
        managerId,
        historyCurrentPage,
        historyItemsPerPage,
      );
      setPointsHistory(response.content);
      setHistoryTotalPages(response.totalPages);
      setHistoryTotalElements(response.totalElements);
    } catch (error) {
      console.error("CSV upload error:", error);
      setCsvMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to upload CSV file. Please check the file format and try again.",
      });
    } finally {
      setLoadingCsv(false);
    }
  };

  // Helper function to get user name by ID
  const getUserNameById = (userId: number): string => {
    const user = teamMembers.find((member) => member.id === userId);
    return user ? user.fullName : "Unknown User";
  };

  const getSelectedUsersText = () => {
    if (formData.userIds.length === 0) return "Select team members";
    if (formData.userIds.length === 1) {
      const user = teamMembers.find(
        (member) => member.id === formData.userIds[0],
      );
      return user ? user.fullName : "Selected: 1 member";
    }
    return `Selected: ${formData.userIds.length} members`;
  };

  // Remove old pagination calculations and keep only server-side pagination
  const currentHistoryItems = pointsHistory;

  // Reset to first page when needed
  useEffect(() => {
    setHistoryCurrentPage(0);
  }, []);

  return (
    <>
      <Breadcrumb pageName="Points Allocation" />

      <div className="grid grid-cols-1 gap-8 p-6 lg:grid-cols-2">
        {/* Instructions Panel */}
        <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
          <div className="mb-6 flex items-center">
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Points Allocation Guidelines
            </h2>
          </div>

          <div className="mb-6 rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-700 dark:bg-yellow-900/20">
            <div className="flex items-start">
              <svg
                className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-yellow-600 dark:text-yellow-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-sm text-yellow-800 dark:text-yellow-300">
                Reward team members with points for achievements, performance,
                and contributions to boost morale and engagement. You can now
                select multiple team members at once.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-start space-x-4 rounded-lg border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-600 dark:bg-gray-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-green-500 to-green-600 font-bold text-white shadow-md">
                1
              </div>
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <svg
                    className="mr-2 h-5 w-5 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  <h3 className="font-semibold text-black dark:text-white">
                    Select Team Members
                  </h3>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Choose one or more team members from your managed team to
                  allocate points to.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 rounded-lg border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-600 dark:bg-gray-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600 font-bold text-white shadow-md">
                2
              </div>
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <svg
                    className="mr-2 h-5 w-5 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                    />
                  </svg>
                  <h3 className="font-semibold text-black dark:text-white">
                    Set Point Amount
                  </h3>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Determine appropriate point value based on achievement level
                  and company guidelines.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4 rounded-lg border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-600 dark:bg-gray-700">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600 font-bold text-white shadow-md">
                3
              </div>
              <div className="flex-1">
                <div className="mb-2 flex items-center">
                  <svg
                    className="mr-2 h-5 w-5 text-blue-600 dark:text-blue-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                  <h3 className="font-semibold text-black dark:text-white">
                    Add Recognition Comment
                  </h3>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  Provide specific feedback about what the team member did to
                  earn these points.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Points Allocation Form Panel */}
        <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
          <div className="mb-6 flex items-center">
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Allocate Points to Team Member
            </h2>
          </div>

          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-700 dark:bg-green-900/20">
            <div className="flex items-start">
              <svg
                className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-sm font-medium text-green-800 dark:text-green-300">
                Recognizing achievements boosts team morale and encourages
                continued excellence.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {message && (
              <div
                className={`rounded-lg p-4 text-sm ${
                  message.type === "success"
                    ? "border border-green-200 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-900/20 dark:text-green-300"
                    : "border border-red-200 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300"
                }`}
              >
                <div className="flex items-start">
                  <svg
                    className={`mr-3 mt-0.5 h-5 w-5 flex-shrink-0 ${
                      message.type === "success"
                        ? "text-green-600 dark:text-green-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d={
                        message.type === "success"
                          ? "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          : "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      }
                      clipRule="evenodd"
                    />
                  </svg>
                  {message.text}
                </div>
              </div>
            )}

            <div
              className="relative rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-600 dark:bg-gray-700"
              ref={dropdownRef}
            >
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Select Team Members
              </label>
              {loadingTeamMembers ? (
                <div className="flex items-center">
                  <svg
                    className="mr-2 h-4 w-4 animate-spin text-gray-500 dark:text-gray-400"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span className="text-sm text-gray-500 dark:text-gray-300">
                    Loading team members...
                  </span>
                </div>
              ) : (
                <>
                  <div
                    className="flex w-full cursor-pointer items-center justify-between bg-transparent text-sm font-semibold text-black outline-none dark:text-white"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  >
                    <span
                      className={
                        formData.userIds.length === 0
                          ? "text-gray-400 dark:text-gray-500"
                          : ""
                      }
                    >
                      {getSelectedUsersText()}
                    </span>
                    <svg
                      className={`h-4 w-4 text-gray-400 transition-transform dark:text-gray-300 ${isDropdownOpen ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </div>

                  {isDropdownOpen && (
                    <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-700">
                      {teamMembers.length === 0 ? (
                        <div className="p-3 text-sm text-gray-500 dark:text-gray-400">
                          No team members found
                        </div>
                      ) : (
                        <>
                          <div className="border-b border-gray-200 p-2 dark:border-gray-600">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-gray-500 dark:text-gray-300">
                                {formData.userIds.length} of{" "}
                                {teamMembers.length} selected
                              </span>
                              {formData.userIds.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      userIds: [],
                                    }))
                                  }
                                  className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                >
                                  Clear All
                                </button>
                              )}
                            </div>
                          </div>
                          {teamMembers.map((member) => (
                            <div
                              key={member.id}
                              className="flex cursor-pointer items-center p-3 transition-colors hover:bg-gray-50 dark:hover:bg-gray-600"
                              onClick={() => handleUserSelection(member.id)}
                            >
                              <input
                                type="checkbox"
                                checked={formData.userIds.includes(member.id)}
                                onChange={() => handleUserSelection(member.id)}
                                className="mr-3 h-4 w-4 rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                                onClick={(e) => e.stopPropagation()}
                              />
                              <label className="flex-1 cursor-pointer text-sm text-black dark:text-white">
                                {member.fullName}
                              </label>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Show selected members */}
            {formData.userIds.length > 0 && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-900/20">
                <div className="flex items-start">
                  <svg
                    className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div>
                    <p className="mb-2 text-sm font-medium text-blue-800 dark:text-blue-300">
                      Selected Members ({formData.userIds.length}):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {formData.userIds.map((userId) => {
                        const user = teamMembers.find(
                          (member) => member.id === userId,
                        );
                        return user ? (
                          <span
                            key={userId}
                            className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800 dark:bg-blue-800 dark:text-blue-200"
                          >
                            {user.fullName}
                            <button
                              type="button"
                              onClick={() => handleUserSelection(userId)}
                              className="ml-1.5 inline-flex h-3 w-3 items-center justify-center rounded-full text-blue-600 hover:bg-blue-200 dark:text-blue-300 dark:hover:bg-blue-700"
                            >
                              <svg
                                className="h-2 w-2"
                                stroke="currentColor"
                                fill="none"
                                viewBox="0 0 8 8"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="1.5"
                                  d="M1 1l6 6m0-6L1 7"
                                />
                              </svg>
                            </button>
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-600 dark:bg-gray-700">
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Points Amount
              </label>
              <div className="flex items-center">
                <svg
                  className="mr-2 h-5 w-5 text-yellow-500"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.518 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount || ""}
                  onChange={handleInputChange}
                  required
                  min="1"
                  step="1"
                  placeholder="0"
                  className="w-full bg-transparent text-sm font-semibold text-black outline-none dark:text-white"
                />
              </div>
            </div>

            <div className="rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-600 dark:bg-gray-700">
              <label className="mb-2 block text-xs font-medium text-gray-500 dark:text-gray-300">
                Recognition Comment
              </label>
              <textarea
                name="comment"
                value={formData.comment}
                onChange={handleInputChange}
                required
                rows={4}
                placeholder="Describe what the team member did to earn these points..."
                className="w-full resize-none bg-transparent text-sm font-semibold text-black placeholder-gray-400 outline-none dark:text-white dark:placeholder-gray-500"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={loading || formData.userIds.length === 0}
              className="w-full rounded-lg bg-gradient-to-r from-yellow-500 to-yellow-600 px-6 py-3 font-medium text-white shadow-lg transition-all duration-200 hover:from-yellow-600 hover:to-yellow-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg
                    className="-ml-1 mr-3 h-5 w-5 animate-spin text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Processing...
                </span>
              ) : (
                `Allocate Points to ${formData.userIds.length} Member${formData.userIds.length !== 1 ? "s" : ""}`
              )}
            </button>
          </form>
        </div>
      </div>

      {/* CSV Upload Section for Client Admin */}
      {isClientAdmin && (
        <div className="mt-8 p-6">
          <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
            <div className="mb-6 flex items-center">
              <div className="mr-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-green-500 to-green-600">
                <svg
                  className="h-6 w-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-black dark:text-white">
                Bulk Points Allocation (CSV Upload)
              </h2>
            </div>

            <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-900/20">
              <div className="flex items-start">
                <svg
                  className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 dark:text-blue-400"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
                <div>
                  <p className="mb-2 text-sm font-medium text-blue-800 dark:text-blue-300">
                    CSV Format Requirements:
                  </p>
                  <ul className="space-y-1 text-sm text-blue-700 dark:text-blue-300">
                    <li>
                      • Header row:{" "}
                      <code className="rounded bg-blue-100 px-1 dark:bg-blue-800">
                        email,points
                      </code>
                    </li>
                    <li>
                      • Each row:{" "}
                      <code className="rounded bg-blue-100 px-1 dark:bg-blue-800">
                        user@example.com,100
                      </code>
                    </li>
                    <li>• Email addresses must exist in the system</li>
                    <li>• Points must be a positive integer</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              {csvMessage && (
                <div
                  className={`rounded-lg p-4 text-sm ${
                    csvMessage.type === "success"
                      ? "border border-green-200 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-900/20 dark:text-green-300"
                      : "border border-red-200 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300"
                  }`}
                >
                  <div className="flex items-start">
                    <svg
                      className={`mr-3 mt-0.5 h-5 w-5 flex-shrink-0 ${
                        csvMessage.type === "success"
                          ? "text-green-600 dark:text-green-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d={
                          csvMessage.type === "success"
                            ? "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            : "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        }
                        clipRule="evenodd"
                      />
                    </svg>
                    {csvMessage.text}
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-gray-100 bg-white p-6 dark:border-gray-600 dark:bg-gray-700">
                <label className="mb-4 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Upload CSV File
                </label>

                <div className="flex items-center space-x-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleCsvFileChange}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100 dark:text-gray-400 dark:file:bg-blue-900 dark:file:text-blue-300"
                  />
                </div>

                {csvFile && (
                  <div className="mt-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-600">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <svg
                          className="mr-2 h-5 w-5 text-green-500"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {csvFile.name} ({(csvFile.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <button
                        onClick={handleCsvUpload}
                        disabled={loadingCsv}
                        className="rounded-lg bg-gradient-to-r from-green-500 to-green-600 px-4 py-2 font-medium text-white shadow-md transition-all duration-200 hover:from-green-600 hover:to-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {loadingCsv ? (
                          <span className="flex items-center">
                            <svg
                              className="-ml-1 mr-2 h-4 w-4 animate-spin text-white"
                              fill="none"
                              viewBox="0 0 24 24"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                              ></circle>
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              ></path>
                            </svg>
                            Uploading...
                          </span>
                        ) : (
                          "Upload & Process"
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Button and Modal for Points Allocation History */}
      <div className="mt-8 p-6">
        <div className="mb-4 flex justify-end">
        </div>
        <ExportModal
          isOpen={isExportModalOpen}
          onClose={() => {
            setIsExportModalOpen(false);
            setExportError(null);
          }}
          startDate={startDate}
          endDate={endDate}
          onError={setExportError}
        />
        {exportError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
            {exportError}
          </div>
        )}
        <div className="rounded-lg border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-8 shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:from-gray-800 dark:to-gray-900 dark:shadow-card">
          <div className="mb-6 flex items-center">
            <div className="mr-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-blue-600">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-black dark:text-white">
              Points Allocation History
            </h2>
          </div>

          {/* Date Filters and Export Button */}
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
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-transparent">Export</label>
                <button
                  className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-green-700 focus:ring-2 focus:ring-green-600/20"
                  onClick={() => setIsExportModalOpen(true)}
                  type="button"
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

          {loadingHistory ? (
            <div className="flex items-center justify-center py-12">
              <svg
                className="mr-3 h-8 w-8 animate-spin text-yellow-500"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <div className="text-lg text-gray-600 dark:text-gray-400">
                Loading points history...
              </div>
            </div>
          ) : pointsHistory.length === 0 ? (
            <div className="py-12 text-center">
              <svg
                className="mx-auto mb-4 h-16 w-16 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
              <h3 className="mb-2 text-lg font-medium text-gray-900 dark:text-white">
                No History Found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                No points allocation history found.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                      <TableHead className="h-12 px-4 text-left font-semibold text-dark dark:text-white">
                        Team Member
                      </TableHead>
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Date & Time
                      </TableHead>
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Points
                      </TableHead>
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Comment
                      </TableHead>
                      <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                        Status
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentHistoryItems.map((item, index) => (
                      <TableRow
                        key={item.id || index}
                        className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                      >
                        <TableCell className="h-14 px-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-medium text-primary">
                              {(item.userId
                                ? getUserNameById(item.userId)
                                : item.creatorName || "Team Member"
                              )
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .toUpperCase()
                                .slice(0, 2)}
                            </div>
                            <div className="font-medium text-dark dark:text-white">
                              {item.userId
                                ? getUserNameById(item.userId)
                                : item.creatorName || "Team Member"}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                          {new Date(item.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            },
                          )}
                        </TableCell>
                        <TableCell className="h-14 px-4 text-center">
                          <div className="flex items-center justify-center">
                            <svg
                              className="mr-2 h-5 w-5 text-yellow-500"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.518 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                            <span className="text-lg font-semibold text-yellow-600 dark:text-yellow-400">
                              {item.amount.toLocaleString()}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="h-14 max-w-xs px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                          <div className="truncate" title={item.comment}>
                            {item.comment}
                          </div>
                        </TableCell>
                        <TableCell className="h-14 px-4 text-center">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              item.status === "approved" ||
                              item.status === "completed"
                                ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-200"
                                : item.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-200"
                                  : item.status === "rejected"
                                    ? "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-200"
                                    : "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-200"
                            }`}
                          >
                            {item.status || "Allocated"}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Component */}
              <Pagination
                currentPage={historyCurrentPage + 1}
                totalPages={historyTotalPages}
                totalItems={historyTotalElements}
                itemsPerPage={historyItemsPerPage}
                onPageChange={(page) => setHistoryCurrentPage(page - 1)}
                showInfo={true}
                maxVisiblePages={5}
              />

              <div className="mt-4 rounded-b-lg border-t border-gray-200 bg-gray-50 px-6 py-3 dark:border-gray-600 dark:bg-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-700 dark:text-gray-200">
                      Total Records: {historyTotalElements}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-700 dark:text-gray-200">
                      Total Points:
                    </span>
                    <div className="flex items-center">
                      <svg
                        className="mr-1 h-5 w-5 text-yellow-500"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.518 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                      </svg>
                      <span className="text-lg font-semibold text-yellow-600 dark:text-yellow-400">
                        {pointsHistory
                          .reduce((sum, item) => sum + item.amount, 0)
                          .toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
