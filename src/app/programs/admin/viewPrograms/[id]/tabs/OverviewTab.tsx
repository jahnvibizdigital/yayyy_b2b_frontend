"use client";

import { ProgramDetails, updateProgramPostPublish } from "@/lib/programsApi";
import { fetchFinanceOverview } from "@/lib/api";
import { Calendar, Users, Wallet, Target, Award, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";

interface OverviewTabProps {
  program: ProgramDetails;
  onProgramUpdate?: () => void;
}

export default function OverviewTab({
  program,
  onProgramUpdate,
}: OverviewTabProps) {
  const [masterWalletBalance, setMasterWalletBalance] = useState<number | null>(
    null,
  );
  const [isLoadingMasterWallet, setIsLoadingMasterWallet] = useState(true);
  const [showAddPointsModal, setShowAddPointsModal] = useState(false);
  const [pointsToAdd, setPointsToAdd] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  useEffect(() => {
    const loadMasterWallet = async () => {
      try {
        const financeData = await fetchFinanceOverview();
        setMasterWalletBalance(financeData.clientWalletBalance || 0);
      } catch (error) {
        console.error("Failed to fetch master wallet balance:", error);
        setMasterWalletBalance(0);
      } finally {
        setIsLoadingMasterWallet(false);
      }
    };
    loadMasterWallet();
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const totalBudget = program.budget?.programBudget || 0;
  const usedBudget = program.budget?.budgetUsed || 0;
  const remainingBudget = program.budget?.remainingBudget || (totalBudget - usedBudget);
  const initialBudget = program.budget?.initialBudget || totalBudget;
  const budgetUsage =
    totalBudget > 0 ? Math.round((usedBudget / totalBudget) * 100) : 0;

  const handleAddPoints = async () => {
    setError("");
    const points = parseInt(pointsToAdd);

    if (!points || points <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (masterWalletBalance !== null && points > masterWalletBalance) {
      setError("Insufficient balance in Master Wallet");
      return;
    }

    setIsSubmitting(true);
    try {
      const newBudget = totalBudget + points;
      await updateProgramPostPublish(program.programId, {
        programBudget: newBudget,
      });

      setShowAddPointsModal(false);
      setPointsToAdd("");

      // Refresh master wallet balance
      const financeData = await fetchFinanceOverview();
      setMasterWalletBalance(financeData.clientWalletBalance || 0);

      // Refresh program data
      if (onProgramUpdate) {
        await onProgramUpdate();
      }

      // Show success message
      setSuccessMessage("Points added successfully!");
    } catch (err: any) {
      setError(err.message || "Failed to add points");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Success Message Toast */}
      {successMessage && (
        <div className="animate-slide-in-right fixed right-4 top-4 z-50">
          <div className="flex items-center gap-3 rounded-lg bg-green-500 px-6 py-3 text-white shadow-lg">
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span className="font-medium">{successMessage}</span>
          </div>
        </div>
      )}

      {/* Program Info Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Calendar className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Duration</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(program.startDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <p className="text-sm text-gray-500">
            {new Date(program.endDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Users className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Participants</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {program.budget?.participantIds.length || 0}
          </p>
          <p className="text-sm text-gray-500">employees</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Wallet className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Overall Progress</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {program.programOverallProgress
              ? `${program.programOverallProgress}%`
              : "N/A"}
          </p>
          <p className="text-sm text-gray-500">completion</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Target className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Target Scope</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {program.targets.targetScope || "Individual"}
          </p>
        </div>
      </div>

      {/* Wallet Overview - Combined Program & Master Wallet */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Budget Usage
            </h2>
          </div>
          <button
            onClick={() => setShowAddPointsModal(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-md transition-all hover:bg-blue-700 hover:shadow-lg"
          >
            <Plus size={18} />
            Add Points
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Program Wallet Section */}
          <div className="rounded-xl bg-white p-6">
            <div className="mb-8">
              <h3 className="mb-4 text-5xl font-bold text-gray-900">
                {usedBudget.toLocaleString("en-IN")}
              </h3>
              <p className="text-base text-gray-500">
                of {totalBudget.toLocaleString("en-IN")} points used
              </p>
              <p className="mt-1 text-3xl font-semibold text-green-600">
                {budgetUsage}%
              </p>
            </div>

            <div className="relative mb-6">
              <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-green-600 transition-all duration-500 ease-out"
                  style={{ width: `${Math.min(budgetUsage, 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="mb-2 text-lg font-semibold text-green-600">
                  {remainingBudget.toLocaleString("en-IN")}
                </p>
                <p className="text-sm text-gray-500">Remaining</p>
              </div>
              <div>
                <p className="mb-2 text-lg font-semibold text-gray-900">
                  {(initialBudget || 0).toLocaleString("en-IN")}
                </p>
                <p className="text-sm text-gray-500">Program Wallet Balance</p>
              </div>
            </div>
          </div>

          {/* Master Wallet Section */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 shadow-md">
                <Wallet className="text-white" size={24} />
              </div>
              <div>
                <p className="text-lg font-bold text-gray-900">Master Wallet</p>
                <p className="text-xs text-gray-500">
                  Organization's main balance
                </p>
              </div>
            </div>

            <div className="mb-6">
              <p className="mb-2 text-sm text-gray-600">Available Balance</p>
              {isLoadingMasterWallet ? (
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
                  <p className="text-xl font-bold text-gray-400">Loading...</p>
                </div>
              ) : (
                <p className="text-4xl font-bold text-gray-900">
                  {(masterWalletBalance || 0).toLocaleString("en-IN")}
                  <span className="ml-2 text-lg font-normal text-gray-500">
                    points
                  </span>
                </p>
              )}
            </div>

            <div className="rounded-lg bg-blue-50 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                  <svg
                    className="h-4 w-4 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-700">
                    Transfer points from Master Wallet to Program Wallet using
                    the "Add Points" button above
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Targets & Metrics and Assigned Managers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Targets & Metrics */}
        {program.targets.metrics.length > 0 && (
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="mb-4 flex items-center text-xl font-bold text-gray-900">
              <Award className="mr-2 text-blue-600" size={24} />
              Targets & Metrics
            </h2>
            <div className="space-y-4">
              {program.targets.metrics.map((metric: any, index: number) => (
                <div
                  key={index}
                  className="rounded-lg border border-gray-200 p-4"
                >
                  <div className="mb-3 flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {metric.metricType}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Target: {metric.totalValue} {metric.unit}
                      </p>
                      <div className="mt-2 flex gap-4">
                        <span className="text-sm font-medium text-blue-600">
                          👤 {metric.userPoints} User Points
                        </span>
                        {metric.managerPoints > 0 && (
                          <span className="text-sm font-medium text-green-600">
                            👔 {metric.managerPoints} Manager Points
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        metric.partialAllowed
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {metric.partialAllowed ? "Partial Allowed" : "Full Only"}
                    </span>
                  </div>

                  {metric.milestones && metric.milestones.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-2 text-sm font-medium text-gray-700">
                        Milestones:
                      </p>
                      <div className="space-y-2">
                        {metric.milestones.map(
                          (milestone: any, mIndex: number) => (
                            <div
                              key={mIndex}
                              className="rounded bg-gray-50 p-3 text-sm"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-medium">
                                  {milestone.percentage}% Complete
                                </span>
                                <div className="flex gap-4">
                                  <span className="text-blue-600">
                                    👤 {milestone.userPoints} User pts
                                  </span>
                                  {milestone.rewardManager && (
                                    <span className="text-green-600">
                                      👔 {milestone.managerPoints} Manager pts
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Assigned Managers */}
        {program.budget && (
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="mb-2 text-xl font-bold text-gray-900">
              Assigned Managers
            </h2>
            <p className="mb-4 text-sm text-gray-600">
              Budget visibility:{" "}
              {program.budget.showBudgetToManagers ? "Enabled" : "Disabled"}
            </p>

            <div className="space-y-3">
              {program.budget.managerIds.slice(0, 5).map((id, index) => {
                const managerName =
                  program.budget?.managerNames?.[index] || `Manager ${id}`;
                const managerEmail =
                  program.budget?.managerEmails?.[index] ||
                  "No email available";
                return (
                  <div
                    key={id}
                    className="flex items-center gap-3 rounded-lg bg-gray-50 p-3"
                  >
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gray-200">
                      <Users className="text-gray-500" size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900">
                        {managerName}
                      </p>
                      <p className="truncate text-sm text-gray-600">
                        {managerEmail}
                      </p>
                      <p className="text-xs text-gray-400">ID: {id}</p>
                    </div>
                  </div>
                );
              })}
              {program.budget.managerIds.length > 5 && (
                <div className="py-2 text-center">
                  <span className="text-sm text-gray-600">
                    +{program.budget.managerIds.length - 5} more managers
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Points Modal */}
      {showAddPointsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="mx-4 w-full max-w-lg rounded-xl bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                Add Points to Program Wallet
              </h3>
              <button
                onClick={() => {
                  setShowAddPointsModal(false);
                  setPointsToAdd("");
                  setError("");
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <p className="mb-6 text-sm text-gray-600">
              Transfer points from Master Wallet to this program
            </p>

            <div className="mb-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="mb-1 text-sm text-gray-600">
                  Master Wallet Balance
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {(masterWalletBalance || 0).toLocaleString("en-IN")} pts
                </p>
              </div>
              <div className="rounded-lg bg-blue-50 p-4">
                <p className="mb-1 text-sm text-gray-600">
                  Current Program Wallet
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {totalBudget.toLocaleString("en-IN")} pts
                </p>
              </div>
            </div>

            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Points to Add
              </label>
              <input
                type="number"
                value={pointsToAdd}
                onChange={(e) => setPointsToAdd(e.target.value)}
                placeholder="Enter amount"
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                min="1"
              />
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowAddPointsModal(false);
                  setPointsToAdd("");
                  setError("");
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition-colors hover:bg-gray-50"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                onClick={handleAddPoints}
                disabled={isSubmitting}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus size={20} />
                {isSubmitting ? "Adding..." : "Add Points"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
