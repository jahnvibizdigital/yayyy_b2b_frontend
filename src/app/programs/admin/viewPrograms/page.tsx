"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  getAllPrograms,
  Program,
  deleteProgram,
  deleteDraftProgram,
  duplicateProgram,
  PaginatedProgramsResponse,
} from "@/lib/programsApi";
import {
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit,
  Copy,
  Trash2,
} from "lucide-react";
import ConfirmModal from "@/components/ConfirmModal";
import Pagination from "@/components/ui/pagination";
import LoadingOverlay from "@/components/LoadingOverlay";

type ProgramStatus = "ALL" | "DRAFT" | "PUBLISHED" | "ENDED";

export default function ViewProgramsPage() {
  const router = useRouter();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [filteredPrograms, setFilteredPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProgramStatus>("ALL");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [programToDelete, setProgramToDelete] = useState<number | null>(null);
  const [isDeletingProgram, setIsDeletingProgram] = useState(false);
  const [isDuplicatingProgram, setIsDuplicatingProgram] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadPrograms();
  }, [currentPage, pageSize]);

  useEffect(() => {
    filterPrograms();
  }, [programs, searchQuery, statusFilter]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const loadPrograms = async () => {
    try {
      setLoading(true);
      const data: PaginatedProgramsResponse = await getAllPrograms(
        currentPage - 1,
        pageSize,
      );
      setPrograms(data.content);
      setTotalElements(data.totalElements);
      setTotalPages(data.totalPages);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load programs");
    } finally {
      setLoading(false);
    }
  };

  const filterPrograms = () => {
    let filtered = programs;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(
        (program) =>
          program.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          program.departmentIds?.some((id) =>
            String(id).toLowerCase().includes(searchQuery.toLowerCase()),
          ) ||
          String(program.programType)
            .toLowerCase()
            .includes(searchQuery.toLowerCase()),
      );
    }

    // Filter by status
    if (statusFilter !== "ALL") {
      filtered = filtered.filter((program) => program.status === statusFilter);
    }

    // Sort: PUBLISHED programs first, then others
    filtered = filtered.sort((a, b) => {
      if (a.status === "PUBLISHED" && b.status !== "PUBLISHED") return -1;
      if (a.status !== "PUBLISHED" && b.status === "PUBLISHED") return 1;
      return 0;
    });

    setFilteredPrograms(filtered);
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "DRAFT":
        return "bg-orange-100 text-orange-700";
      case "PUBLISHED":
        return "bg-emerald-100 text-emerald-700";
      case "ENDED":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const handleProgramClick = (programId: number) => {
    router.push(`/programs/admin/viewPrograms/${programId}`);
  };

  const handleMenuClick = (e: React.MouseEvent, programId: number) => {
    e.stopPropagation();
    setOpenMenuId(openMenuId === programId ? null : programId);
  };

  const handleViewDetails = (e: React.MouseEvent, programId: number) => {
    e.stopPropagation();
    setOpenMenuId(null);
    router.push(`/programs/admin/viewPrograms/${programId}`);
  };

  const handleEdit = (e: React.MouseEvent, programId: number) => {
    e.stopPropagation();
    setOpenMenuId(null);
    router.push(`/programs/admin/viewPrograms/${programId}/edit`);
  };

  const handleDuplicate = async (e: React.MouseEvent, programId: number) => {
    e.stopPropagation();
    setOpenMenuId(null);

    try {
      setIsDuplicatingProgram(true);
      await duplicateProgram(programId);

      // Reload programs after duplication
      await loadPrograms();

      // Show success message
      setSuccessMessage("Program duplicated successfully!");
    } catch (err: any) {
      alert(err.message || "Failed to duplicate program");
    } finally {
      setIsDuplicatingProgram(false);
    }
  };

  const handleDeleteProgram = async (
    e: React.MouseEvent,
    programId: number,
  ) => {
    e.stopPropagation();
    setOpenMenuId(null);
    setProgramToDelete(programId);
    setShowDeleteModal(true);
  };

  const confirmDeleteProgram = async () => {
    if (!programToDelete) return;

    try {
      setIsDeletingProgram(true);

      // Find the program to determine its status
      const programToDeleteObj = programs.find(
        (p) => p.programId === programToDelete,
      );

      // Call appropriate API based on program status
      if (programToDeleteObj?.status === "DRAFT") {
        await deleteDraftProgram(programToDelete);
      } else {
        await deleteProgram(programToDelete);
      }

      // Reload programs after deletion
      await loadPrograms();
      setShowDeleteModal(false);
      setProgramToDelete(null);
      setSuccessMessage("Program deleted successfully!");
    } catch (err: any) {
      alert(err.message || "Failed to delete program");
    } finally {
      setIsDeletingProgram(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading || isDuplicatingProgram) {
    return (
      <LoadingOverlay
        message={
          isDuplicatingProgram
            ? "Duplicating program..."
            : "Loading programs..."
        }
      />
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-red-600">{error}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl px-6 py-8">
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

      <div className="mb-10">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">Programs</h1>
        <p className="text-gray-600">Manage and monitor all your programs</p>
      </div>

      {/* Search and Filter Section */}
      <div className="mb-8 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search
            className="absolute left-4 top-1/2 -translate-y-1/2 transform text-gray-400"
            size={20}
          />
          <input
            type="text"
            placeholder="Search by name, department, or program type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 shadow-sm transition-shadow focus:border-transparent focus:ring-2 focus:ring-gray-900"
          />
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <Filter size={18} />
            <span>Status:</span>
          </div>
          {(["ALL", "DRAFT", "PUBLISHED", "ENDED"] as ProgramStatus[]).map(
            (status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-5 py-2 text-sm font-medium transition-all ${
                  statusFilter === status
                    ? "bg-gray-900 text-white shadow-md"
                    : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {status}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Programs List */}
      <div className="space-y-4">
        {filteredPrograms.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-20 text-center">
            <div className="mb-3 text-gray-400">
              <Search size={48} className="mx-auto" />
            </div>
            <p className="text-lg text-gray-600">
              No programs found matching your criteria.
            </p>
          </div>
        ) : (
          filteredPrograms.map((program, index) => {
            const totalBudget = program.budget?.programBudget || 0;
            // If budgetUsed is not available, fallback to 0 or calculate if possible
            const usedBudget = (program.budget as any)?.budgetUsed ?? 0;
            const remainingBudget = totalBudget - usedBudget;
            const budgetUsagePercentage =
              totalBudget > 0
                ? Math.round((usedBudget / totalBudget) * 100)
                : 0;
            const isLastItems = index >= filteredPrograms.length - 2; // Last 2 items

            return (
              <div
                key={program.programId}
                onClick={() => handleProgramClick(program.programId)}
                className="cursor-pointer rounded-xl border border-gray-200 bg-white p-6 transition-all duration-200 hover:border-gray-300 hover:shadow-md"
              >
                {/* Top Section */}
                <div className="mb-5 flex items-start justify-between">
                  <div className="flex-1">
                    <div className="mb-3 flex items-center gap-3">
                      <h3 className="text-xl font-semibold text-gray-900">
                        {program.name}
                      </h3>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeColor(
                          program.status,
                        )}`}
                      >
                        {program.status === "PUBLISHED"
                          ? "Published"
                          : program.status.toLowerCase()}
                      </span>
                    </div>

                    <div className="flex items-center gap-6 text-sm text-gray-600">
                      <span>
                        Type:{" "}
                        <span className="font-medium text-gray-700">
                          {program.programType}
                        </span>
                      </span>
                      <span>
                        Dept:{" "}
                        <span className="font-medium text-gray-700">
                          {program.departmentIds?.length || 0} departments
                        </span>
                      </span>
                      <span>
                        {program.budget?.participantIds.length || 0}{" "}
                        participants
                      </span>
                    </div>
                  </div>

                  {program.budget && (
                    <div className="ml-6 text-right">
                      <div className="mb-1 text-2xl font-bold text-gray-900">
                        {budgetUsagePercentage}% used
                      </div>
                      <div className="text-sm text-gray-500">
                        {usedBudget.toLocaleString("en-IN")} /{" "}
                        {totalBudget.toLocaleString("en-IN")} pts used
                      </div>
                      <div className="mt-0.5 text-sm font-medium text-blue-600">
                        {remainingBudget.toLocaleString("en-IN")} pts remaining
                      </div>
                      <div className="mt-2 h-2 w-48 overflow-hidden rounded-full bg-gray-100">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{
                            width: `${Math.min(budgetUsagePercentage, 100)}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Section */}
                <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-8 text-sm">
                    <div>
                      <span className="text-gray-500">Duration: </span>
                      <span className="font-medium text-gray-900">
                        {new Date(program.startDate).toLocaleDateString(
                          "en-US",
                          { month: "short", day: "numeric", year: "numeric" },
                        )}{" "}
                        -{" "}
                        {new Date(program.endDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    {program.budget && (
                      <div>
                        <span className="text-gray-500">Budget: </span>
                        <span className="font-medium text-gray-900">
                          {program.budget.programBudget.toLocaleString("en-IN")}{" "}
                          pts
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-500">Managers: </span>
                      <span className="font-medium text-gray-900">
                        {program.budget?.managerIds.length || 0}
                      </span>
                    </div>
                  </div>

                  <div className="relative">
                    <button
                      onClick={(e) => handleMenuClick(e, program.programId)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <MoreVertical size={20} />
                    </button>

                    {openMenuId === program.programId && (
                      <div
                        ref={menuRef}
                        className={`absolute right-0 z-50 w-48 rounded-lg border border-gray-200 bg-white py-1 shadow-lg ${
                          isLastItems ? "bottom-8" : "top-8"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={(e) =>
                            handleViewDetails(e, program.programId)
                          }
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <Eye size={16} />
                          View Details
                        </button>
                        <button
                          onClick={(e) => handleEdit(e, program.programId)}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <Edit size={16} />
                          Edit
                        </button>
                        <button
                          onClick={(e) => handleDuplicate(e, program.programId)}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <Copy size={16} />
                          Duplicate
                        </button>
                        <div className="my-1 border-t border-gray-100"></div>
                        {program.status === "DRAFT" && (
                          <button
                            onClick={(e) =>
                              handleDeleteProgram(e, program.programId)
                            }
                            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={16} />
                            Delete Program
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {filteredPrograms.length > 0 && totalPages > 1 && (
        <div className="mt-8">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalElements}
            itemsPerPage={pageSize}
            onPageChange={handlePageChange}
            showInfo={true}
            maxVisiblePages={5}
          />
        </div>
      )}

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setProgramToDelete(null);
        }}
        onConfirm={confirmDeleteProgram}
        title="Delete Program"
        message="Are you sure you want to delete this program? This action will permanently remove all program data and cannot be undone."
        confirmText="Delete Program"
        cancelText="Cancel"
        type="danger"
        isLoading={isDeletingProgram}
      />
    </div>
  );
}
