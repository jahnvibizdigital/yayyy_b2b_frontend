"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getManagerPrograms, Program } from "@/lib/programsApi";
import {
  Search,
  Target,
  TrendingUp,
  Users,
  Package,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function ManagersDashboardPrograms() {
  const router = useRouter();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  useEffect(() => {
    fetchPrograms();
  }, [currentPage, pageSize]);

  const fetchPrograms = async () => {
    try {
      setLoading(true);
      const data = await getManagerPrograms(currentPage, pageSize);
      setPrograms(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err: any) {
      setError(err.message || "Failed to fetch manager programs");
    } finally {
      setLoading(false);
    }
  };

  const filteredPrograms = programs.filter((program) => {
    const matchesSearch = program.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "All Status" || program.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Helper function to format metric type
  const formatMetricType = (metricType: string) => {
    if (metricType.startsWith("CUSTOM_")) {
      return "Custom Metric";
    }
    return metricType
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  // Helper function to get status badge colors based on API status
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "PUBLISHED":
        return "bg-blue-100 text-blue-700";
      case "ENDED":
        return "bg-gray-100 text-gray-700";
      case "DRAFT":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const totalPrograms = filteredPrograms.length;
  const activePrograms = filteredPrograms.filter(
    (p) => p.status === "PUBLISHED",
  ).length;
  const totalParticipants = [
    ...new Set(filteredPrograms.flatMap((p) => p.budget?.participantIds || [])),
  ].length;
  const completedPrograms = filteredPrograms.filter(
    (p) => p.status === "ENDED",
  ).length;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
          <div className="text-lg text-gray-600">Loading programs...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-lg text-red-600">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="mb-2 text-3xl font-bold text-gray-900">My Programs</h1>
          <p className="text-gray-600">
            View and manage programs assigned to you
          </p>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 transform text-gray-400" />
            <input
              type="text"
              placeholder="Search programs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white py-3 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-w-[150px] rounded-lg border border-gray-200 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option>All Status</option>
            <option>PUBLISHED</option>
            <option>ENDED</option>
            <option>DRAFT</option>
          </select>
        </div>

        {/* Programs List */}
        {filteredPrograms.length === 0 ? (
          <div className="rounded-lg bg-white p-12 text-center shadow-sm">
            <p className="text-gray-500">No programs found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPrograms.map((program) => (
              <div
                key={program.programId}
                onClick={() =>
                  router.push(`/programs/managers-view/${program.programId}`)
                }
                className="cursor-pointer rounded-lg bg-white p-6 shadow-sm transition-all hover:scale-[1.01] hover:shadow-lg"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex-1">
                    <div className="mb-2 flex items-center gap-3">
                      <h3 className="text-xl font-semibold text-gray-900">
                        {program.name}
                      </h3>
                      <span
                        className={`rounded px-3 py-1 text-xs font-semibold ${getStatusBadgeClass(program.status)}`}
                      >
                        {program.status}
                      </span>
                    </div>
                    <p className="mb-4 text-sm text-gray-600">
                      {program.description || program.programType}
                    </p>
                    <div className="flex gap-4 text-sm">
                      <span className="flex items-center gap-1 rounded bg-gray-100 px-3 py-1 text-gray-700">
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        {new Date(program.startDate).toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric" },
                        )}{" "}
                        -{" "}
                        {new Date(program.endDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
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
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </div>{" "}
                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-gray-600">Overall Progress</span>
                    <span className="font-semibold text-gray-900">
                      {program.programOverallProgress !== undefined
                        ? `${program.programOverallProgress.toFixed(1)}%`
                        : "0%"}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200">
                    <div
                      className="h-2 rounded-full bg-blue-600"
                      style={{
                        width: `${Math.min(program.programOverallProgress || 0, 100)}%`,
                      }}
                    ></div>
                  </div>
                  {program.targets?.metrics &&
                    program.targets.metrics.length > 0 && (
                      <div className="mt-2 text-xs text-gray-500">
                        <span>Target Scope: </span>
                        <span className="font-medium">
                          {program.targets?.targetScope || "Individual"}
                        </span>
                        <span className="mx-2">•</span>
                        <span>
                          {formatMetricType(
                            program.targets.metrics[0].metricType,
                          )}
                          {program.targets.metrics[0].totalValue && (
                            <>
                              {" "}
                              - {program.targets.metrics[0].totalValue}{" "}
                              {program.targets.metrics[0].unit}
                            </>
                          )}
                        </span>
                      </div>
                    )}
                </div>
                {/* Stats Row */}
                <div className="mb-4 grid grid-cols-4 gap-4">
                  <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {program.budget?.participantIds?.length || 0}
                    </div>
                    <div className="text-xs text-gray-600">Team Members</div>
                  </div>
                  <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {program.targets?.metrics?.length || 0}
                    </div>
                    <div className="text-xs text-gray-600">Metrics</div>
                  </div>
                  <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {program.budget?.managerIds?.length || 0}
                    </div>
                    <div className="text-xs text-gray-600">Managers</div>
                  </div>
                  <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {program.targets?.metrics?.[0]?.milestones?.length || 0}
                    </div>
                    <div className="text-xs text-gray-600">Milestones</div>
                  </div>
                </div>
                {/* Footer */}
                <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Budget Used</span>
                      <span className="text-lg font-bold text-gray-900">
                        {(program.budget?.budgetUsed || 0).toLocaleString()}
                      </span>
                      <span className="text-sm text-gray-500">pts</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600">Remaining</span>
                      <span className="text-lg font-bold text-blue-600">
                        {(
                          (program.budget?.programBudget || 0) -
                          (program.budget?.budgetUsed || 0)
                        ).toLocaleString()}
                      </span>
                      <span className="text-sm text-gray-500">pts</span>
                    </div>
                  </div>
                  {/* <div className="text-xs text-gray-500">
                    {(() => {
                      const now = new Date();
                      const endDate = new Date(program.endDate);
                      const diffTime = endDate.getTime() - now.getTime();
                      const diffDays = Math.ceil(
                        diffTime / (1000 * 60 * 60 * 24),
                      );

                      if (diffDays < 0) {
                        return "Ended";
                      } else if (diffDays === 0) {
                        return "Ends today";
                      } else if (diffDays === 1) {
                        return "Ends tomorrow";
                      } else {
                        return `${diffDays} days remaining`;
                      }
                    })()}
                  </div> */}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && (
          <div className="mt-6 flex items-center justify-between rounded-lg bg-white p-4 shadow-sm">
            <div className="text-sm text-gray-600">
              Showing {currentPage * pageSize + 1} to{" "}
              {Math.min((currentPage + 1) * pageSize, totalElements)} of{" "}
              {totalElements} programs
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
                disabled={currentPage === 0}
                className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              <div className="flex items-center gap-1">
                {totalPages > 0 &&
                  Array.from({ length: totalPages }, (_, i) => i).map(
                    (page) => {
                      // Show first page, last page, current page, and pages around current
                      if (
                        page === 0 ||
                        page === totalPages - 1 ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`min-w-[40px] rounded-lg px-3 py-2 text-sm font-medium ${
                              currentPage === page
                                ? "bg-blue-600 text-white"
                                : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            {page + 1}
                          </button>
                        );
                      } else if (
                        page === currentPage - 2 ||
                        page === currentPage + 2
                      ) {
                        return (
                          <span key={page} className="px-2 text-gray-400">
                            ...
                          </span>
                        );
                      }
                      return null;
                    },
                  )}
              </div>
              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))
                }
                disabled={currentPage === totalPages - 1 || totalPages <= 1}
                className="flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
