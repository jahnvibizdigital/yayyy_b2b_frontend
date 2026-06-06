"use client";
import React, { useState, useEffect } from "react";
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
import { API_BASE_URL } from "@/config/api";
import { getBudgetHistoryByManagerId } from "@/lib/budgetApis";

interface ManagerDashboard {
  totalPointsRedeemed: number;
  mangerWalletBalance: number;
  teamSize: number;
  totalPointsEarned: number;
  pendingRedemptions: number;
}

interface TeamMember {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  dateOfJoining: string | null;
  designation: string | null;
  employeeId: string | null;
  roles: string[];
  status: string;
  department: string | null;
  managerId: number;
}

interface Transaction {
  id: number;
  userId: number;
  amount: number;
  type: string;
  reference: string;
  createdAt: string;
}

interface TransactionResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: Transaction[];
}

interface TeamSummary {
  userId: number;
  userName: string;
  pointsEarned: number;
  pointsRedeemed: number;
  balance: number;
}

interface BudgetHistory {
  id: number;
  createdBy: number;
  managerId: number;
  amount: number;
  status: string;
  createdAt: string;
  comment: string;
  pendingApprovals: number;
  approverId1: number | null;
  approverId2: number | null;
}

interface BudgetHistoryResponse {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  content: BudgetHistory[];
}

export default function Page() {
  const [dashboardData, setDashboardData] = useState<ManagerDashboard | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<'members' | 'transactions' | 'summary'>('members');
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionResponse, setTransactionResponse] = useState<TransactionResponse | null>(null);
  const [teamSummary, setTeamSummary] = useState<TeamSummary[]>([]);
  const [budgetHistory, setBudgetHistory] = useState<BudgetHistory[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [transactionPage, setTransactionPage] = useState(0);
  const [transactionSize] = useState(20);
  const [teamLoading, setTeamLoading] = useState(false);
  const [mainTab, setMainTab] = useState<'dashboard' | 'analytics'>('dashboard');
  const [budgetHistoryPage, setBudgetHistoryPage] = useState(1);
  const budgetHistoryItemsPerPage = 10;
  const [budgetHistoryLoading, setBudgetHistoryLoading] = useState(false);
  const [budgetHistoryResponse, setBudgetHistoryResponse] = useState<BudgetHistoryResponse | null>(null);

  const fetchManagerDashboard = async () => {
    setLoading(true);
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem("accessToken") || "";

      const response = await fetch(`${baseUrl}/api/v1/manager-dashboard`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch manager dashboard: ${response.statusText}`,
        );
      }

      const data = await response.json();
      setDashboardData(data);
    } catch (error) {
      console.error("Failed to fetch manager dashboard:", error);
      setMessage({ type: "error", text: "Failed to load manager dashboard" });
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamMembers = async () => {
    setTeamLoading(true);
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem("accessToken") || "";

      const response = await fetch(`${baseUrl}/api/v1/managers/team`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch team members: ${response.statusText}`);
      }

      const data = await response.json();
      setTeamMembers(data);
    } catch (error) {
      console.error("Failed to fetch team members:", error);
      setMessage({ type: "error", text: "Failed to load team members" });
    } finally {
      setTeamLoading(false);
    }
  };

  const fetchTeamTransactions = async (userId?: string, page: number = 0) => {
    setTeamLoading(true);
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem("accessToken") || "";
      const userIdParam = userId ? `&userId=${userId}` : '';
      
      const response = await fetch(
        `${baseUrl}/api/v1/managers/team/transactions?page=${page}&size=${transactionSize}${userIdParam}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch transactions: ${response.statusText}`);
      }

      const data = await response.json();
      setTransactionResponse(data);
      setTransactions(data.content || []);
    } catch (error) {
      console.error("Failed to fetch transactions:", error);
      setMessage({ type: "error", text: "Failed to load transactions" });
    } finally {
      setTeamLoading(false);
    }
  };

  const fetchTeamSummary = async () => {
    setTeamLoading(true);
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem("accessToken") || "";

      const response = await fetch(`${baseUrl}/api/v1/managers/team/summary`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch team summary: ${response.statusText}`);
      }

      const data = await response.json();
      setTeamSummary(data);
    } catch (error) {
      console.error("Failed to fetch team summary:", error);
      setMessage({ type: "error", text: "Failed to load team summary" });
    } finally {
      setTeamLoading(false);
    }
  };

  const fetchBudgetHistory = async (page: number = 0) => {
    setBudgetHistoryLoading(true);
    try {
      const managerId = localStorage.getItem("userId");

      if (!managerId) {
        throw new Error("Manager ID not found");
      }

      const response = await getBudgetHistoryByManagerId(Number(managerId), page, budgetHistoryItemsPerPage);
      setBudgetHistoryResponse(response);
      setBudgetHistory(response.content);
    } catch (error) {
      console.error("Failed to fetch budget history:", error);
      setMessage({ type: "error", text: "Failed to load budget history" });
    } finally {
      setBudgetHistoryLoading(false);
    }
  };

  const totalBudgetPages = budgetHistoryResponse?.totalPages || 0;

  useEffect(() => {
    fetchManagerDashboard();
    fetchTeamMembers();
    fetchTeamSummary();
    fetchBudgetHistory(0);
  }, []);

  useEffect(() => {
    if (budgetHistoryPage > 0) {
      fetchBudgetHistory(budgetHistoryPage - 1);
    }
  }, [budgetHistoryPage]);

  useEffect(() => {
    if (activeTab === 'transactions') {
      fetchTeamTransactions(selectedUserId, transactionPage);
    }
  }, [activeTab, selectedUserId, transactionPage]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getRedemptionPercentage = () => {
    if (!dashboardData || dashboardData.totalPointsEarned === 0) return 0;
    return Math.round(
      (dashboardData.totalPointsRedeemed / dashboardData.totalPointsEarned) *
        100,
    );
  };

  const handleTabChange = (tab: 'members' | 'transactions' | 'summary') => {
    setActiveTab(tab);
    if (tab === 'transactions' && transactions.length === 0) {
      fetchTeamTransactions();
    }
  };

  const handleUserFilter = (userId: string) => {
    setSelectedUserId(userId);
    setTransactionPage(0);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'text-green-500';
      case 'pending':
        return 'text-yellow-500';
      case 'deleted':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'deleted':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'MANAGER':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'CLIENT_ADMIN':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'USER':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getUserName = (userId: number) => {
    const member = teamMembers.find(m => m.id === userId);
    return member ? `${member.firstName} ${member.lastName}` : `User ${userId}`;
  };

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'CREDIT':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'DEBIT':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const handleNextPage = () => {
    if (transactionResponse && transactionPage < transactionResponse.totalPages - 1) {
      setTransactionPage(transactionPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (transactionPage > 0) {
      setTransactionPage(transactionPage - 1);
    }
  };

  const handleMainTabChange = (tab: 'dashboard' | 'analytics') => {
    setMainTab(tab);
    if (tab === 'analytics') {
      if (teamMembers.length === 0) fetchTeamMembers();
      if (teamSummary.length === 0) fetchTeamSummary();
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'REJECTED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const handleBudgetPageChange = (page: number) => {
    setBudgetHistoryPage(page);
  };

  return (
    <>
      <Breadcrumb pageName="Dashboard" />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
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

        {/* Main Tab Navigation */}
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="mb-8 flex justify-center">
            <div className="flex space-x-2 rounded-2xl bg-white p-2 shadow-xl dark:bg-gray-800">
              {[
                { key: 'dashboard', label: 'Dashboard Overview', icon: '📈', description: 'Key metrics & performance' },
                { key: 'analytics', label: 'Team Analytics & Logs', icon: '🔍', description: 'Detailed team insights' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => handleMainTabChange(tab.key as any)}
                  className={`group flex flex-col items-center space-y-2 rounded-xl px-8 py-4 font-semibold transition-all duration-300 ${
                    mainTab === tab.key
                      ? 'bg-blue-500 text-white shadow-lg transform scale-105'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{tab.icon}</span>
                    <div className="text-left">
                      <div className="font-bold">{tab.label}</div>
                      <div className={`text-xs ${mainTab === tab.key ? 'text-blue-100' : 'text-gray-500 dark:text-gray-500'}`}>
                        {tab.description}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Dashboard Overview Tab */}
          {mainTab === 'dashboard' && (
            <div>
              {/* Manager Dashboard Cards */}
              {loading ? (
                <div className="flex items-center justify-center py-32">
                  <div className="text-center">
                    <div className="mx-auto mb-6 h-20 w-20 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500"></div>
                    <p className="text-xl font-semibold text-gray-600 dark:text-gray-400">
                      Loading your dashboard data...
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
              ) : dashboardData ? (
                <div className="grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
                  <div className="group relative transform rounded-3xl border border-gray-200 bg-white p-8 shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl dark:border-gray-700 dark:bg-gray-800">
                    <div className="absolute left-0 top-0 h-2 w-full rounded-t-3xl bg-emerald-500"></div>
                    <div className="mb-6 flex items-start justify-between">
                      <div className="flex-1">
                        <div className="mb-2 flex items-center space-x-2">
                          <div className="h-3 w-3 animate-pulse rounded-full bg-emerald-500"></div>
                          <p className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Manager Wallet Balance
                          </p>
                        </div>
                        <p className="mb-2 text-4xl font-black text-emerald-600 dark:text-emerald-400">
                          💎 {formatCurrency(dashboardData.mangerWalletBalance)}
                        </p>
                      </div>
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 transition-transform duration-300 group-hover:scale-110 dark:bg-emerald-900/30">
                        <span className="text-2xl">💼</span>
                      </div>
                    </div>
                    <div className="rounded-2xl border-l-4 border-emerald-500 bg-emerald-50 p-4 dark:bg-emerald-900/20">
                      <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                        💡 Your available balance for team management
                      </p>
                    </div>
                  </div>

                  <div className="group relative transform rounded-3xl border border-gray-200 bg-white p-8 shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl dark:border-gray-700 dark:bg-gray-800">
                    <div className="absolute left-0 top-0 h-2 w-full rounded-t-3xl bg-blue-500"></div>
                    <div className="mb-6 flex items-start justify-between">
                      <div className="flex-1">
                        <div className="mb-2 flex items-center space-x-2">
                          <div className="h-3 w-3 animate-pulse rounded-full bg-blue-500"></div>
                          <p className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Team Size
                          </p>
                        </div>
                        <p className="mb-2 text-4xl font-black text-blue-600 dark:text-blue-400">
                          👥 {dashboardData.teamSize}
                        </p>
                      </div>
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-100 transition-transform duration-300 group-hover:scale-110 dark:bg-blue-900/30">
                        <span className="text-2xl">🤝</span>
                      </div>
                    </div>
                    <div className="rounded-2xl border-l-4 border-blue-500 bg-blue-50 p-4 dark:bg-blue-900/20">
                      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                        👑 Total team members under your management
                      </p>
                    </div>
                  </div>

                  <div className="group relative transform rounded-3xl border border-gray-200 bg-white p-8 shadow-lg transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl dark:border-gray-700 dark:bg-gray-800">
                    <div className="absolute left-0 top-0 h-2 w-full rounded-t-3xl bg-orange-500"></div>
                    <div className="mb-6 flex items-start justify-between">
                      <div className="flex-1">
                        <div className="mb-2 flex items-center space-x-2">
                          <div className="h-3 w-3 animate-pulse rounded-full bg-orange-500"></div>
                          <p className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                            Total Points Earned
                          </p>
                        </div>
                        <p className="mb-2 text-4xl font-black text-orange-600 dark:text-orange-400">
                          ⭐ {formatCurrency(dashboardData.totalPointsEarned)}
                        </p>
                      </div>
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100 transition-transform duration-300 group-hover:scale-110 dark:bg-orange-900/30">
                        <span className="text-2xl">🏆</span>
                      </div>
                    </div>
                    <div className="rounded-2xl border-l-4 border-orange-500 bg-orange-50 p-4 dark:bg-orange-900/20">
                      <p className="text-sm font-semibold text-orange-700 dark:text-orange-300">
                        🎯 Total points accumulated by your team
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-32 text-center">
                  <div className="mb-8 animate-bounce text-8xl">👥</div>
                  <h3 className="mb-4 text-3xl font-bold text-gray-900 dark:text-white">
                    No Data Available
                  </h3>
                  <p className="mx-auto mb-8 max-w-md text-xl text-gray-600 dark:text-gray-400">
                    We couldn't load your manager dashboard. Please check your
                    connection and try again.
                  </p>
                  <button
                    onClick={fetchManagerDashboard}
                    className="transform rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 px-8 py-4 font-bold text-white shadow-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">🔄</span>
                      <span>Try Again</span>
                    </div>
                  </button>
                </div>
              )}

              {/* Budget History Section */}
              {dashboardData && (
                <div className="mt-12">
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Budget History ({budgetHistoryResponse?.totalElements || 0})
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        Track your budget allocation requests and approvals
                      </p>
                    </div>

                  </div>

                  {budgetHistoryLoading ? (
                    <div className="flex justify-center py-12">
                      <div className="text-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500 mx-auto mb-4"></div>
                        <p className="text-lg font-medium text-gray-600 dark:text-gray-400">
                          Loading budget history...
                        </p>
                      </div>
                    </div>
                  ) : budgetHistory.length > 0 ? (
                    <>
                      <div className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
                        <Table>
                          <TableHeader>
                            <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                              <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                                Amount
                              </TableHead>
                              <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                                Status
                              </TableHead>
                              <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                                Comment
                              </TableHead>
                              <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                                Pending Approvals
                              </TableHead>
                              <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                                Created At
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {budgetHistory.map((budget) => (
                              <TableRow
                                key={budget.id}
                                className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                              >
                                <TableCell className="h-14 px-4 text-center font-medium text-gray-900 dark:text-white">
                                  <span className="text-lg font-bold text-green-600 dark:text-green-400 flex items-center justify-center gap-1">
                                    💎 {formatCurrency(budget.amount)}
                                  </span>
                                </TableCell>
                                <TableCell className="h-14 px-4 text-center">
                                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusBadgeColor(budget.status)}`}>
                                    {budget.status}
                                  </span>
                                </TableCell>
                                <TableCell className="h-14 px-4 text-center text-gray-900 dark:text-white">
                                  <span className="max-w-xs truncate block" title={budget.comment}>
                                    {budget.comment || 'No comment'}
                                  </span>
                                </TableCell>
                                <TableCell className="h-14 px-4 text-center">
                                  <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                                    budget.pendingApprovals > 0 
                                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                      : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                                  }`}>
                                    {budget.pendingApprovals}
                                  </span>
                                </TableCell>

                                <TableCell className="h-14 px-4 text-center text-gray-600 dark:text-gray-400">
                                  <div>
                                    <div className="font-medium">{new Date(budget.createdAt).toLocaleDateString()}</div>
                                    <div className="text-xs text-gray-500 dark:text-gray-500">
                                      {new Date(budget.createdAt).toLocaleTimeString()}
                                    </div>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Pagination Component */}
                      <Pagination
                        currentPage={budgetHistoryPage}
                        totalPages={totalBudgetPages}
                        totalItems={budgetHistoryResponse?.totalElements || 0}
                        itemsPerPage={budgetHistoryItemsPerPage}
                        onPageChange={handleBudgetPageChange}
                        showInfo={true}
                        maxVisiblePages={5}
                      />
                    </>
                  ) : (
                    <div className="rounded-lg border border-gray-200 bg-white p-12 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800">
                      <h4 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                        No Budget History Found
                      </h4>
                      <p className="text-gray-500 dark:text-gray-400">
                        You don't have any budget allocation history yet.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Team Analytics & Logs Tab */}
          {mainTab === 'analytics' && (
            <div>
              <div className="mb-8 text-center">
                <h2 className="mb-4 text-3xl font-bold text-gray-900 dark:text-white">
                  Team Analytics & Logs
                </h2>
                <p className="text-lg text-gray-600 dark:text-gray-400">
                  Detailed insights into your team's performance and activities
                </p>
              </div>

              {/* Analytics Sub-Tab Navigation */}
              <div className="mb-8 flex justify-center">
                <div className="flex space-x-1 rounded-2xl bg-white p-1 shadow-lg dark:bg-gray-800">
                  {[
                    { key: 'members', label: 'Team Members', icon: '👥' },
                    { key: 'transactions', label: 'Transactions', icon: '💳' },
                    { key: 'summary', label: 'Summary', icon: '📊' }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => handleTabChange(tab.key as any)}
                      className={`flex items-center space-x-2 rounded-xl px-6 py-3 font-semibold transition-all duration-300 ${
                        activeTab === tab.key
                          ? 'bg-blue-500 text-white shadow-lg transform scale-105'
                          : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                      }`}
                    >
                      <span>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Analytics Tab Content */}
              <div className="rounded-3xl bg-white p-8 shadow-xl dark:bg-gray-800">
                {activeTab === 'members' && (
                  <div>
                    <div className="mb-6 flex items-center justify-between">
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Team Members ({teamMembers.length})
                      </h3>
                    </div>
                    
                    {teamLoading ? (
                      <div className="flex justify-center py-12">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500"></div>
                      </div>
                    ) : teamMembers.length > 0 ? (
                      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {teamMembers.map((member) => (
                          <div
                            key={member.id}
                            className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-lg transition-all duration-300 hover:shadow-xl dark:border-gray-700 dark:from-gray-800 dark:to-gray-700"
                          >
                            <div className="mb-4 flex items-center space-x-3">
                              <div className="h-14 w-14 rounded-full bg-gradient-to-r from-blue-500 to-blue-500 flex items-center justify-center text-white font-bold text-lg">
                                {member.firstName.charAt(0).toUpperCase()}{member.lastName.charAt(0).toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <h4 className="font-bold text-gray-900 dark:text-white">
                                  {member.firstName} {member.lastName}
                                </h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  {member.designation || 'No Designation'}
                                </p>
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {member.roles.map((role) => (
                                    <span
                                      key={role}
                                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${getRoleColor(role)}`}
                                    >
                                      {role}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-3">
                              <div className="flex justify-between items-start">
                                <span className="text-sm text-gray-600 dark:text-gray-400">Email:</span>
                                <span className="text-sm font-medium text-gray-900 dark:text-white text-right break-all">
                                  {member.email}
                                </span>
                              </div>
                              
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600 dark:text-gray-400">Phone:</span>
                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                  {member.phone}
                                </span>
                              </div>
                              
                              {member.department && (
                                <div className="flex justify-between">
                                  <span className="text-sm text-gray-600 dark:text-gray-400">Department:</span>
                                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {member.department}
                                  </span>
                                </div>
                              )}
                              
                              <div className="flex justify-between">
                                <span className="text-sm text-gray-600 dark:text-gray-400">Gender:</span>
                                <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                                  {member.gender?.toLowerCase()}
                                </span>
                              </div>
                              
                              {member.dateOfJoining && (
                                <div className="flex justify-between">
                                  <span className="text-sm text-gray-600 dark:text-gray-400">Joined:</span>
                                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {new Date(member.dateOfJoining).toLocaleDateString()}
                                  </span>
                                </div>
                              )}
                              
                              <div className="flex justify-between items-center">
                                <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${getStatusBgColor(member.status)}`}>
                                  {member.status}
                                </span>
                              </div>
                              
                              {member.employeeId && (
                                <div className="flex justify-between">
                                  <span className="text-sm text-gray-600 dark:text-gray-400">Employee ID:</span>
                                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {member.employeeId}
                                  </span>
                                </div>
                              )}
                            </div>
                            
                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                                <span>ID: {member.id}</span>
                                <span>•</span>
                                <span>Manager ID: {member.managerId}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-12 text-center">
                        <div className="mb-4 text-6xl">👥</div>
                        <h4 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                          No Team Members Found
                        </h4>
                        <p className="text-gray-500 dark:text-gray-400">
                          You don't have any team members assigned yet.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'transactions' && (
                  <div>
                    <div className="mb-6 flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
                      <div>
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                          Team Transactions
                        </h3>
                        {transactionResponse && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            Showing {transactionResponse.content.length} of {transactionResponse.totalElements} transactions
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col space-y-2 md:flex-row md:space-x-4 md:space-y-0">
                        <select
                          value={selectedUserId}
                          onChange={(e) => handleUserFilter(e.target.value)}
                          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="">All Members</option>
                          {teamMembers.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.firstName} {member.lastName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {teamLoading ? (
                      <div className="flex justify-center py-12">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500"></div>
                      </div>
                    ) : transactions.length > 0 ? (
                      <>
                        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                          <table className="w-full text-left">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                              <tr>
                                <th className="px-6 py-3 font-semibold text-gray-900 dark:text-white">ID</th>
                                <th className="px-6 py-3 font-semibold text-gray-900 dark:text-white">User</th>
                                <th className="px-6 py-3 font-semibold text-gray-900 dark:text-white">Type</th>
                                <th className="px-6 py-3 font-semibold text-gray-900 dark:text-white">Amount</th>
                                <th className="px-6 py-3 font-semibold text-gray-900 dark:text-white">Reference</th>
                                <th className="px-6 py-3 font-semibold text-gray-900 dark:text-white">Date</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                              {transactions.map((transaction) => (
                                <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                  <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                                    #{transaction.id}
                                  </td>
                                  <td className="px-6 py-4 text-gray-900 dark:text-white">
                                    {getUserName(transaction.userId)}
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${getTransactionTypeColor(transaction.type)}`}>
                                      {transaction.type}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                                    <span className={`${transaction.type === 'CREDIT' ? 'text-green-600' : 'text-red-600'}`}>
                                      {transaction.type === 'CREDIT' ? '+' : '-'}{formatCurrency(transaction.amount)}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                                    <span className="max-w-xs truncate block" title={transaction.reference}>
                                      {transaction.reference}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                                    {new Date(transaction.createdAt).toLocaleDateString()} {new Date(transaction.createdAt).toLocaleTimeString()}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        
                        {/* Pagination */}
                        {transactionResponse && transactionResponse.totalPages > 1 && (
                          <div className="mt-6 flex items-center justify-between">
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              Page {transactionResponse.page + 1} of {transactionResponse.totalPages}
                            </div>
                            <div className="flex space-x-2">
                              <button
                                onClick={handlePrevPage}
                                disabled={transactionPage === 0}
                                className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                              >
                                Previous
                              </button>
                              <button
                                onClick={handleNextPage}
                                disabled={transactionPage >= transactionResponse.totalPages - 1}
                                className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="py-12 text-center">
                        <div className="mb-4 text-6xl">💳</div>
                        <h4 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                          No Transactions Found
                        </h4>
                        <p className="text-gray-500 dark:text-gray-400">
                          {selectedUserId ? 'This team member has no transactions yet.' : 'Your team has no transactions yet.'}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'summary' && (
                  <div>
                    <div className="mb-6 flex items-center justify-between">
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Team Summary ({teamSummary.length} members)
                      </h3>
                    </div>

                    {teamLoading ? (
                      <div className="flex justify-center py-12">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-500"></div>
                      </div>
                    ) : teamSummary.length > 0 ? (
                      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
                        {teamSummary.map((summary) => (
                          <div
                            key={summary.userId}
                            className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-6 shadow-lg transition-all duration-300 hover:shadow-xl dark:border-gray-700 dark:from-gray-800 dark:to-gray-700"
                          >
                            <div className="mb-4 flex items-center space-x-3">
                              <div className="h-12 w-12 rounded-full bg-gradient-to-r from-green-500 to-blue-500 flex items-center justify-center text-white font-bold">
                                {summary.userName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="text-lg font-bold text-gray-900 dark:text-white">{summary.userName}</h4>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                  User ID: {summary.userId}
                                </p>
                              </div>
                            </div>
                            
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 gap-3">
                                <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                  <div>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">Points Earned</span>
                                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                                      {formatCurrency(summary.pointsEarned)}
                                    </div>
                                  </div>
                                  <div className="text-2xl">💎</div>
                                </div>
                                
                                <div className="flex justify-between items-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                                  <div>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">Points Redeemed</span>
                                    <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                                      {formatCurrency(summary.pointsRedeemed)}
                                    </div>
                                  </div>
                                  <div className="text-2xl">🎁</div>
                                </div>
                                
                                <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                  <div>
                                    <span className="text-sm text-gray-600 dark:text-gray-400">Current Balance</span>
                                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                                      {formatCurrency(summary.balance)}
                                    </div>
                                  </div>
                                  <div className="text-2xl">💰</div>
                                </div>
                              </div>
                              
                              <div className="pt-3 border-t border-gray-200 dark:border-gray-600">
                                <div className="mb-2 flex justify-between text-sm">
                                  <span className="text-gray-600 dark:text-gray-400">Redemption Rate</span>
                                  <span className="font-medium">
                                    {summary.pointsEarned > 0 
                                      ? Math.round((summary.pointsRedeemed / summary.pointsEarned) * 100)
                                      : 0}%
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                                  <div
                                    className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-500 transition-all duration-1000"
                                    style={{
                                      width: `${summary.pointsEarned > 0 
                                        ? (summary.pointsRedeemed / summary.pointsEarned) * 100
                                        : 0}%`
                                    }}
                                  ></div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-12 text-center">
                        <div className="mb-4 text-6xl">📊</div>
                        <h4 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                          No Summary Data Available
                        </h4>
                        <p className="text-gray-500 dark:text-gray-400">
                          Team summary data is not available at the moment.
                        </p>
                      </div>
                    )}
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
