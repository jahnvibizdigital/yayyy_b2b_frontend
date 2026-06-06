"use client";

import React, { useEffect, useState } from "react";
import {
  getProgramProgress,
  UserTargetProgress,
  PaginatedProgressResponse,
} from "@/lib/programsApi";
import {
  Target,
  RefreshCw,
  AlertCircle,
  Users,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import ProgressCard from "@/app/programs/components/ProgressCard";
import Pagination from "@/components/ui/pagination";

interface MyProgressTabProps {
  programId: number;
}

export default function MyProgressTab({ programId }: MyProgressTabProps) {
  const [myProgress, setMyProgress] = useState<UserTargetProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<number>(0);
  const [expandedTargets, setExpandedTargets] = useState<Set<number>>(
    new Set(),
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(10);

  useEffect(() => {
    // Get user ID from localStorage
    if (typeof window !== "undefined") {
      const storedUserId = parseInt(localStorage.getItem("userId") || "0");
      setUserId(storedUserId);
    }
    fetchProgress();
  }, [programId, currentPage]);

  const fetchProgress = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getProgramProgress(
        programId,
        currentPage - 1,
        pageSize,
      );

      // Get current user ID
      const currentUserId =
        typeof window !== "undefined"
          ? parseInt(localStorage.getItem("userId") || "0")
          : 0;

      // Filter to show only current user's progress
      const userProgress =
        currentUserId > 0
          ? response.content.filter((t) => t.userId === currentUserId)
          : response.content;

      setMyProgress(userProgress);
      setTotalPages(response.totalPages);
      setTotalElements(userProgress.length);
    } catch (err: any) {
      setError(err.message || "Failed to fetch progress");
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const toggleTargetExpansion = (targetId: number) => {
    setExpandedTargets((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(targetId)) {
        newSet.delete(targetId);
      } else {
        newSet.add(targetId);
      }
      return newSet;
    });
  };

  const handleProgressSave = async (
    userId: number,
    targetId: number,
    value: number,
  ) => {
    // Refresh progress after save
    await fetchProgress();
  };

  // Calculate overall statistics
  const calculateStats = () => {
    if (myProgress.length === 0) {
      return {
        averageProgress: 0,
        completedTargets: 0,
        totalPoints: 0,
        totalAchievedValue: 0,
        totalTargetValue: 0,
      };
    }

    const averageProgress =
      myProgress.reduce((sum, t) => sum + t.percentage, 0) / myProgress.length;
    const completedTargets = myProgress.filter(
      (t) => t.percentage >= 100,
    ).length;
    const totalPoints = myProgress.reduce((sum, t) => {
      return (
        sum +
        (t.milestones
          ?.filter((m) => m.achieved)
          .reduce((pts, m) => pts + m.userPoints, 0) || 0)
      );
    }, 0);
    const totalAchievedValue = myProgress.reduce(
      (sum, t) => sum + t.achievedValue,
      0,
    );
    const totalTargetValue = myProgress.reduce(
      (sum, t) => sum + t.targetValue,
      0,
    );

    return {
      averageProgress,
      completedTargets,
      totalPoints,
      totalAchievedValue,
      totalTargetValue,
    };
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3">
          <RefreshCw className="animate-spin text-gray-400" size={24} />
          <span className="text-lg text-gray-600">
            Loading your progress...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-8">
        <div className="mb-4 flex items-center gap-3">
          <AlertCircle className="text-red-600" size={24} />
          <h3 className="text-lg font-semibold text-red-900">
            Error Loading Progress
          </h3>
        </div>
        <p className="mb-4 text-red-700">{error}</p>
        <button
          onClick={fetchProgress}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  if (!myProgress || myProgress.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-12 text-center shadow-sm">
        <Target className="mx-auto mb-4 text-gray-400" size={48} />
        <h3 className="mb-2 text-xl font-semibold text-gray-900">
          No Progress Data
        </h3>
        <p className="text-gray-600">
          You don't have any targets assigned in this program yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Progress</h2>
          <p className="mt-1 text-gray-600">
            Track your performance across all assigned targets
          </p>
        </div>
        <button
          onClick={fetchProgress}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          <RefreshCw size={16} className="mr-2 inline" />
          Refresh
        </button>
      </div>

      {/* Progress Table */}
      {!loading && !error && myProgress.length > 0 && (
        <>
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Target
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Achieved Points
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Achieved
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Target
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Progress
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {myProgress.map((target) => {
                    const earnedPoints =
                      target.milestones
                        ?.filter((m) => m.achieved)
                        .reduce((sum, m) => sum + m.userPoints, 0) || 0;

                    return (
                      <React.Fragment key={target.targetId}>
                        <tr className="hover:bg-gray-50">
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                                <Target className="text-blue-600" size={20} />
                              </div>
                              <div>
                                <div className="text-sm font-medium capitalize text-gray-900">
                                  {target.targetName.replace(/_/g, " ")}
                                </div>
                                <div className="text-sm text-gray-500">
                                  ID: {target.targetId}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700">
                              🎉 {earnedPoints} Points
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="text-sm font-medium text-gray-900">
                              {target.achievedValue.toLocaleString()}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="text-sm text-gray-900">
                              {target.targetValue.toLocaleString()}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="h-2 max-w-[100px] flex-1 rounded-full bg-gray-200">
                                <div
                                  className="h-2 rounded-full bg-blue-600"
                                  style={{
                                    width: `${Math.min(target.percentage, 100)}%`,
                                  }}
                                />
                              </div>
                              <span className="text-sm font-medium text-gray-900">
                                {target.percentage.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4">
                            <button
                              onClick={() =>
                                toggleTargetExpansion(target.targetId)
                              }
                              className="flex items-center gap-1 rounded-lg px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                            >
                              {expandedTargets.has(target.targetId) ? (
                                <>
                                  <ChevronUp size={16} />
                                  <span>Hide</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown size={16} />
                                  <span>View</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                        {expandedTargets.has(target.targetId) && (
                          <tr>
                            <td colSpan={6} className="bg-gray-50 px-6 py-4">
                              <div className="space-y-4">
                                <h4 className="text-sm font-semibold text-gray-700">
                                  Progress Details
                                </h4>
                                <ProgressCard
                                  target={target}
                                  userId={userId}
                                  onProgressSave={handleProgressSave}
                                />
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {totalElements > 0 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalElements}
              itemsPerPage={pageSize}
              onPageChange={handlePageChange}
              showInfo={true}
              alwaysShow={true}
            />
          )}
        </>
      )}
    </div>
  );
}
