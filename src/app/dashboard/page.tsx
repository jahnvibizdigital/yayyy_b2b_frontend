"use client";
import React, { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { API_BASE_URL } from "@/config/api";
import Pagination from "@/components/ui/pagination";
import ExportModal from "./ExportModal";
import ColumnFilter from "@/components/ui/ColumnFilter";
import { fetchFinanceOverview as fetchFinanceOverviewAPI } from "@/lib/api";

interface FinanceOverview {
  clientWalletBalance: number;
  totalBudgetAllocated: number;
  totalBudgetUsed: number;
  totalBudgetRemaining: number;
  pendingLoadRequests: number;
}

interface ClientLog {
  id: number;
  tenantId: number;
  tenantName: string;
  clientId: number;
  clientName: string;
  entityType: string;
  entityId: number;
  actionType: string;
  comment: string;
  createdAt: string;
}

interface ClientLogsResponse {
  content: ClientLog[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export default function Page() {
  // Define columns for client logs export
  const columns = [
    { key: "id", label: "ID" },
    { key: "tenantId", label: "Tenant ID" },
    { key: "tenantName", label: "Tenant Name" },
    { key: "clientId", label: "Client ID" },
    { key: "clientName", label: "Client Name" },
    { key: "entityType", label: "Entity Type" },
    { key: "entityId", label: "Entity ID" },
    { key: "action", label: "Action" },
    { key: "comment", label: "Comment" },
    { key: "createdAt", label: "Created At" },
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

  const [financeData, setFinanceData] = useState<FinanceOverview | null>(null);
  const [clientLogs, setClientLogs] = useState<ClientLogsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "overview" | "logs"
  >("overview");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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
    tenantId: true,
    tenantName: true,
    clientId: true,
    clientName: true,
    entityType: true,
    entityId: true,
    action: true,
    comment: true,
    createdAt: true,
  });

  // Export modal state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const fetchFinanceOverview = async () => {
    setLoading(true);
    try {
      const data = await fetchFinanceOverviewAPI();
      setFinanceData(data);
    } catch (error) {
      console.error("Failed to fetch finance overview:", error);
      setMessage({ type: "error", text: "Failed to load finance overview" });
    } finally {
      setLoading(false);
    }
  };

  const fetchClientLogs = async (page: number = 1) => {
    setLogsLoading(true);
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem("accessToken") || "";

      const response = await fetch(
        `${baseUrl}/api/v1/users/client-logs?page=${page - 1}&size=${pageSize}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch client logs: ${response.statusText}`);
      }

      const data = await response.json();
      setClientLogs(data);
    } catch (error) {
      console.error("Failed to fetch client logs:", error);
      setMessage({ type: "error", text: "Failed to load activity logs" });
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceOverview();
    if (activeTab === "logs") {
      fetchClientLogs(currentPage);
    }
  }, [activeTab, currentPage]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const getActionTypeIcon = (actionType: string) => {
    const icons: { [key: string]: string } = {
      CREATE: "➕",
      UPDATE: "✏️",
      DELETE: "🗑️",
      APPROVE: "✅",
      REJECT: "❌",
      CHANGE_STATUS: "🔄",
      ALLOCATE_TO_MANAGER: "💼",
      LOAD_MONEY_REQUEST: "💳",
    };
    return icons[actionType] || "📝";
  };

  const getEntityTypeColor = (entityType: string) => {
    const colors: { [key: string]: string } = {
      USER: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
      BUDGET_ALLOCATION:
        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200",
      DEPARTMENT:
        "bg-beige-100 text-beige-800 dark:bg-beige-900/30 dark:text-beige-200",
      PROGRAM:
        "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200",
      MILESTONE:
        "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-200",
      DESIGNATION:
        "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
      PROGRAM_TYPE:
        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200",
      LOAD_MONEY:
        "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200",
    };
    return (
      colors[entityType] ||
      "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-200"
    );
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const tabs = [
    {
      id: "overview",
      name: "Financial Overview",
      icon: "💰",
      description: "Real-time financial metrics and insights",
    },
    {
      id: "logs",
      name: "Activity Logs",
      icon: "📋",
      description: "Track all system activities and changes",
    }
    
  ];

  return (
    <>
      <Breadcrumb pageName="Dashboard" />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
        {/* Floating Message */}
        {message && (
          <div
            className={`animate-slide-in-right fixed right-6 top-20 z-50 transform rounded-2xl border-2 p-4 shadow-2xl backdrop-blur-lg transition-all duration-500 ${
              message.type === "success"
                ? "border-emerald-400 bg-white text-emerald-800 dark:bg-gray-800 dark:text-emerald-200"
                : "border-red-400 bg-white text-red-800 dark:bg-gray-800 dark:text-red-200"
            }`}
          >
            <div className="flex items-center space-x-3">
              <div
                className={`h-3 w-3 rounded-full ${message.type === "success" ? "bg-emerald-500" : "bg-red-500"} animate-pulse`}
              ></div>
              <span className="font-semibold">{message.text}</span>
              <button
                onClick={() => setMessage(null)}
                className="ml-4 rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Enhanced Hero Section with Tabs */}
        <div className="relative overflow-hidden bg-white shadow-xl dark:bg-gray-800">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-600 opacity-5"></div>
          <div className="relative mx-auto max-w-7xl px-6 py-12">
            {/* Header */}
            <div className="mb-8 text-center">
              <h4 className="mb-4 bg-gradient-to-r from-blue-600 to-blue-600 bg-clip-text text-2xl text-transparent dark:text-white md:text-2xl">
                Your entire business performance clear, connected, and in one
                dashboard.
              </h4>
            </div>

            {/* Enhanced Tab Navigation */}
            <div className="mb-8">
              <div className="mx-auto max-w-5xl">
                <div className="flex flex-col gap-4 sm:flex-row">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() =>
                        setActiveTab(
                          tab.id as "overview" | "logs" ,
                        )
                      }
                      className={`group relative flex-1 transform overflow-hidden rounded-2xl p-6 text-left transition-all duration-300 hover:scale-105 ${
                        activeTab === tab.id
                          ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-2xl"
                          : "bg-white text-gray-700 shadow-lg hover:shadow-xl dark:bg-gray-700 dark:text-gray-200"
                      }`}
                    >
                      <div className="relative z-10">
                        <div className="mb-4 flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div
                              className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${
                                activeTab === tab.id
                                  ? "bg-white/20"
                                  : "bg-gray-100 dark:bg-gray-600"
                              }`}
                            >
                              <span className="text-2xl">{tab.icon}</span>
                            </div>
                            <div>
                              <h3 className="text-xl font-bold">{tab.name}</h3>
                              <p
                                className={`text-sm ${
                                  activeTab === tab.id
                                    ? "text-white/80"
                                    : "text-gray-500 dark:text-gray-400"
                                }`}
                              >
                                {tab.description}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Active Tab Indicator */}
                        <div
                          className={`h-1 w-full rounded-full transition-all duration-500 ${
                            activeTab === tab.id
                              ? "bg-white/40"
                              : "bg-gray-200 dark:bg-gray-600"
                          }`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${
                              activeTab === tab.id ? "w-full bg-white" : "w-0"
                            }`}
                          ></div>
                        </div>
                      </div>

                      {/* Background Pattern */}
                      <div className="absolute inset-0 opacity-10">
                        <div className="h-full w-full bg-gradient-to-br from-transparent to-black/20"></div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Content */}
        <div className="relative">
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="animate-fade-in">
              <div className="mx-auto max-w-7xl px-6 py-8">
                {/* Finance Overview Cards */}
                {loading ? (
                  <div className="flex items-center justify-center py-32">
                    <div className="text-center">
                      <div className="mx-auto mb-6 h-20 w-20 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500"></div>
                      <p className="text-xl font-semibold text-gray-600 dark:text-gray-400">
                        Loading your financial data...
                      </p>
                      <div className="mt-4 flex justify-center space-x-2">
                        <div className="h-2 w-2 animate-bounce rounded-full bg-blue-400"></div>
                        <div
                          className="h-2 w-2 animate-bounce rounded-full bg-blue-400"
                          style={{ animationDelay: "0.1s" }}
                        ></div>
                        <div
                          className="h-2 w-2 animate-bounce rounded-full bg-blue-400"
                          style={{ animationDelay: "0.2s" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                ) : financeData ? (
                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
                    {/* Client Wallet Balance */}
                    <div className="group relative transform rounded-3xl border border-gray-200 bg-white p-8 shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl dark:border-gray-700 dark:bg-gray-800">
                      <div className="absolute left-0 top-0 h-2 w-full rounded-t-3xl bg-emerald-500"></div>
                      <div className="mb-6 flex items-start justify-between">
                        <div className="flex-1">
                          <div className="mb-2 flex items-center space-x-2">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-emerald-500"></div>
                            <p className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                              Reward Points
                            </p>
                          </div>
                          <p className="mb-2 text-4xl font-black text-emerald-600 dark:text-emerald-400">
                            💎 {formatCurrency(financeData.clientWalletBalance)}
                          </p>
                        </div>
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 transition-transform duration-300 group-hover:scale-110 dark:bg-emerald-900/30">
                          <span className="text-2xl">💳</span>
                        </div>
                      </div>
                      <div className="rounded-2xl border-l-4 border-emerald-500 bg-emerald-50 p-4 dark:bg-emerald-900/20">
                        <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                          💡 Available for immediate transactions
                        </p>
                      </div>
                    </div>

                    {/* Total Budget Allocated */}
                    <div className="group relative transform rounded-3xl border border-gray-200 bg-white p-8 shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl dark:border-gray-700 dark:bg-gray-800">
                      <div className="absolute left-0 top-0 h-2 w-full rounded-t-3xl bg-blue-500"></div>
                      <div className="mb-6 flex items-start justify-between">
                        <div className="flex-1">
                          <div className="mb-2 flex items-center space-x-2">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-blue-500"></div>
                            <p className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                              Budget Allocated
                            </p>
                          </div>
                          <p className="mb-2 text-4xl font-black text-blue-600 dark:text-blue-400">
                            💎{" "}
                            {formatCurrency(financeData.totalBudgetAllocated)}
                          </p>
                        </div>
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 transition-transform duration-300 group-hover:scale-110 dark:bg-blue-900/30">
                          <span className="text-2xl">📊</span>
                        </div>
                      </div>
                      <div className="rounded-2xl border-l-4 border-blue-500 bg-blue-50 p-4 dark:bg-blue-900/20">
                        <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                          📈 Total approved budget allocation
                        </p>
                      </div>
                    </div>

                    {/* Pending Load Requests */}
                    <div className="group relative transform rounded-3xl border border-gray-200 bg-white p-8 shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl dark:border-gray-700 dark:bg-gray-800">
                      <div className="absolute left-0 top-0 h-2 w-full rounded-t-3xl bg-beige-500"></div>
                      <div className="mb-6 flex items-start justify-between">
                        <div className="flex-1">
                          <div className="mb-2 flex items-center space-x-2">
                            <div className="h-3 w-3 animate-pulse rounded-full bg-beige-500"></div>
                            <p className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                              Pending Load Requests
                            </p>
                          </div>
                          <p className="text-beige-600 mb-2 text-4xl font-black dark:text-beige-400">
                            {financeData.pendingLoadRequests}
                          </p>
                        </div>
                        <div className="dark:bg-beige-900/30 flex h-16 w-16 items-center justify-center rounded-2xl bg-beige-100 transition-transform duration-300 group-hover:scale-110">
                          <span className="text-2xl">⏳</span>
                        </div>
                      </div>
                      <div className="dark:bg-beige-900/20 rounded-2xl border-l-4 border-beige-500 bg-beige-50 p-4">
                        <p className="text-beige-700 text-sm font-semibold dark:text-beige-300">
                          {financeData.pendingLoadRequests === 0
                            ? "✅ All requests processed"
                            : "⏰ Awaiting approval"}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-32 text-center">
                    <div className="mb-8 animate-bounce text-8xl">📊</div>
                    <h3 className="mb-4 text-3xl font-bold text-gray-900 dark:text-white">
                      No Data Available
                    </h3>
                    <p className="mx-auto mb-8 max-w-md text-xl text-gray-600 dark:text-gray-400">
                      We couldn't load your financial overview. Please check
                      your connection and try again.
                    </p>
                    <button
                      onClick={fetchFinanceOverview}
                      className="transform rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 px-8 py-4 font-bold text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-xl">🔄</span>
                        <span>Try Again</span>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Activity Logs Tab */}
          {activeTab === "logs" && (
            <div className="animate-fade-in">
              <div className="mx-auto max-w-7xl px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                    Activity Logs
                  </h2>
                  <p className="mt-2 text-gray-600 dark:text-gray-400">
                    Track all system activities and user actions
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

                {/* Logs Content */}
                {logsLoading ? (
                  <div className="flex items-center justify-center py-32">
                    <div className="text-center">
                      <div className="mx-auto mb-6 h-20 w-20 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500"></div>
                      <p className="text-xl font-semibold text-gray-600 dark:text-gray-400">
                        Loading activity logs...
                      </p>
                    </div>
                  </div>
                ) : clientLogs && clientLogs.content.length > 0 ? (
                  <div className="space-y-6">
                    {/* Page Info */}
                    <div className="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-2 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                      <span>
                        Showing {(currentPage - 1) * pageSize + 1} to{" "}
                        {Math.min(
                          currentPage * pageSize,
                          clientLogs.totalElements,
                        )}{" "}
                        of {clientLogs.totalElements} activities
                      </span>
                      <span>
                        Page {currentPage} of {clientLogs.totalPages}
                      </span>
                    </div>

                    {/* Logs List */}
                    <div className="space-y-3">
                      {clientLogs.content.map((log) => (
                        <div
                          key={log.id}
                          className="group transform rounded-2xl border border-gray-200 bg-white p-6 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-gray-700 dark:bg-gray-800"
                        >
                          <div className="flex items-start space-x-4">
                            {/* Action Icon */}
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 transition-transform duration-300 group-hover:scale-110 dark:bg-gray-700">
                              <span className="text-xl">
                                {getActionTypeIcon(log.actionType)}
                              </span>
                            </div>

                            {/* Content */}
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="mb-2 flex items-center space-x-2">
                                    <span className="font-bold text-gray-900 dark:text-white">
                                      {log.clientName}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-1 text-xs font-semibold ${getEntityTypeColor(log.entityType)}`}
                                    >
                                      {log.entityType.replace("_", " ")}
                                    </span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      ID: {log.id}
                                    </span>
                                  </div>
                                  <p className="mb-2 text-gray-700 dark:text-gray-300">
                                    {log.comment}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                                    {formatDateTime(log.createdAt)}
                                  </p>
                                  <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
                                    {log.actionType.replace("_", " ")}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    <div className="mt-8 flex justify-center">
                      <Pagination
                        currentPage={currentPage}
                        totalPages={clientLogs.totalPages}
                        totalItems={clientLogs.totalElements}
                        itemsPerPage={pageSize}
                        onPageChange={handlePageChange}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="py-32 text-center">
                    <div className="mb-8 animate-bounce text-8xl">📋</div>
                    <h3 className="mb-4 text-3xl font-bold text-gray-900 dark:text-white">
                      No Activity Logs
                    </h3>
                    <p className="mx-auto mb-8 max-w-md text-xl text-gray-600 dark:text-gray-400">
                      No activity logs found. Start using the system to see
                      activities here.
                    </p>
                    <button
                      onClick={() => fetchClientLogs(1)}
                      className="transform rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 px-8 py-4 font-bold text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-xl">🔄</span>
                        <span>Refresh Logs</span>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

         
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
      `}</style>
    </>
  );
}
