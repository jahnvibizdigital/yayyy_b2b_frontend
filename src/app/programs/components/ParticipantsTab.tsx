"use client";

import React, { useEffect, useState } from "react";
import {
  ProgramDetails,
  getProgramProgress,
  UserTargetProgress,
  PaginatedProgressResponse,
  updateProgramPostPublish,
} from "@/lib/programsApi";
import { fetchAllUsers } from "@/lib/usersApi";
import {
  Users,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import Pagination from "@/components/ui/pagination";
import SearchBar from "@/app/programs/components/SearchBar";
import ProgressCard from "@/app/programs/components/ProgressCard";

interface ParticipantsTabProps {
  program: ProgramDetails;
}

interface UserWithProgress {
  userId: number;
  userName: string;
  userEmail: string;
  targets: UserTargetProgress[];
  hasProgress: boolean;
  totalPoints: number;
  totalUserPoints: number;
}

interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  department?: string;
}

export default function ParticipantsTab({ program }: ParticipantsTabProps) {
  const [progressData, setProgressData] = useState<UserTargetProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedParticipants, setExpandedParticipants] = useState<Set<number>>(
    new Set(),
  );
  const [participantSearchQuery, setParticipantSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(10);
  const [showModal, setShowModal] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadProgress();
  }, [program.programId, currentPage]);

  useEffect(() => {
    const loadAllUsers = async () => {
      if (showModal && allUsers.length === 0) {
        try {
          const users = await fetchAllUsers();
          // @ts-ignore
          setAllUsers(users.content);
        } catch (error) {
          console.error("Error loading users:", error);
        }
      }
    };
    loadAllUsers();
  }, [showModal, allUsers.length]);

  const loadProgress = async () => {
    try {
      setLoading(true);
      const response = await getProgramProgress(
        program.programId,
        currentPage - 1,
        pageSize,
      );

      setProgressData(response.content);
      setTotalPages(response.totalPages);
      setTotalElements(response.totalElements);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load participant progress");
    } finally {
      setLoading(false);
    }
  };

  const toggleParticipantExpansion = (participantId: number) => {
    setExpandedParticipants((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(participantId)) {
        newSet.delete(participantId);
      } else {
        newSet.add(participantId);
      }
      return newSet;
    });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleAddEmployees = async () => {
    if (selectedUserIds.length === 0) return;

    setAdding(true);
    try {
      const updatedParticipantIds = [
        ...(program.budget?.participantIds || []),
        ...selectedUserIds,
      ];

      await updateProgramPostPublish(program.programId, {
        participantIds: updatedParticipantIds,
      });

      // Refresh the progress data to include new participants
      await loadProgress();

      setShowModal(false);
      setSelectedUserIds([]);
      setSearchQuery("");
    } catch (error) {
      console.error("Error adding employees:", error);
      alert("Failed to add employees. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const toggleUserSelection = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const groupedByUser = progressData.reduce(
    (acc, item) => {
      if (!acc[item.userId]) {
        acc[item.userId] = {
          userId: item.userId,
          userName: item.userName,
          userEmail: item.userEmail,
          targets: [],
        };
      }
      acc[item.userId].targets.push(item);
      return acc;
    },
    {} as Record<
      number,
      {
        userId: number;
        userName?: string;
        userEmail?: string;
        targets: UserTargetProgress[];
      }
    >,
  );

  const allParticipants: UserWithProgress[] = Object.values(groupedByUser).map(
    (userGroup) => {
      const userProgress = userGroup.targets;
      const totalPoints = userProgress.reduce(
        (sum, p) => sum + p.achievedValue,
        0,
      );
      const totalUserPoints = userProgress.reduce((sum, p) => {
        // Use achievedPoints from API response directly
        return sum + (p.achievedPoints || 0);
      }, 0);

      return {
        userId: userGroup.userId,
        userName: userGroup.userName || `User ${userGroup.userId}`,
        userEmail: userGroup.userEmail || "",
        targets: userProgress,
        hasProgress: true,
        totalPoints,
        totalUserPoints,
      };
    },
  );

  const filteredParticipants = allParticipants.filter((participant) =>
    participant.userName
      .toLowerCase()
      .includes(participantSearchQuery.toLowerCase()),
  );

  const availableUsers = allUsers.filter(
    (user: User) => !program.budget?.participantIds.includes(user.id),
  );

  const filteredUsers = availableUsers.filter((user: User) =>
    `${user.firstName} ${user.lastName} ${user.email}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            All Participants ({totalElements})
          </h2>
          <p className="mt-1 text-gray-600">
            All enrolled employees with their progress tracking
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-white transition-colors hover:bg-gray-800"
          >
            <UserPlus size={20} />
            <span>Add Employees</span>
          </button>
          <button
            onClick={loadProgress}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {!loading && allParticipants.length > 0 && (
        <SearchBar
          value={participantSearchQuery}
          onChange={setParticipantSearchQuery}
          placeholder="Search participants by name..."
          className="max-w-md"
        />
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
            <p className="text-gray-600">Loading participant progress...</p>
          </div>
        </div>
      )}

      {error && !loading && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-600" size={24} />
            <div>
              <h3 className="font-semibold text-red-900">Error</h3>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {!loading && !error && (
        <div className="space-y-4">
          {allParticipants.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="py-16 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-gray-100 p-4">
                    <Users className="text-gray-400" size={48} />
                  </div>
                </div>
                <p className="mb-2 text-lg text-gray-600">
                  No participants yet
                </p>
                <p className="text-sm text-gray-500">
                  Add employees to this program to get started
                </p>
              </div>
            </div>
          ) : filteredParticipants.length === 0 ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="py-16 text-center">
                <div className="mb-4 flex justify-center">
                  <div className="rounded-full bg-gray-100 p-4">
                    <Search className="text-gray-400" size={48} />
                  </div>
                </div>
                <p className="mb-2 text-lg text-gray-600">
                  No participants found
                </p>
                <p className="text-sm text-gray-500">
                  Try adjusting your search query
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-gray-200 bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          User Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Achieved Points
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Achieved Targets
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Total Target Value
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Percentage
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white">
                      {filteredParticipants.map((participant) => {
                        const totalTargetValue = participant.targets.reduce(
                          (sum, p) => sum + p.targetValue,
                          0,
                        );
                        const totalAchievedValue = participant.targets.reduce(
                          (sum, p) => sum + p.achievedValue,
                          0,
                        );
                        const percentage =
                          totalTargetValue > 0
                            ? (totalAchievedValue / totalTargetValue) * 100
                            : 0;

                        return (
                          <React.Fragment key={participant.userId}>
                            <tr className="hover:bg-gray-50">
                              <td className="whitespace-nowrap px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                                    <Users
                                      className="text-blue-600"
                                      size={20}
                                    />
                                  </div>
                                  <div>
                                    <div className="text-sm font-medium capitalize text-gray-900">
                                      {participant.userName}
                                    </div>
                                    {participant.userEmail && (
                                      <div className="text-xs text-gray-500">
                                        {participant.userEmail}
                                      </div>
                                    )}
                                    <div className="text-xs text-gray-400">
                                      ID: {participant.userId}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-6 py-4">
                                <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
                                  🎉 {participant.totalUserPoints || 0} Points
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-6 py-4">
                                <div className="text-sm font-medium text-gray-900">
                                  {totalAchievedValue.toLocaleString()}
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-6 py-4">
                                <div className="text-sm text-gray-900">
                                  {totalTargetValue.toLocaleString()}
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-6 py-4">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 max-w-[100px] flex-1 rounded-full bg-gray-200">
                                    <div
                                      className="h-2 rounded-full bg-blue-600"
                                      style={{
                                        width: `${Math.min(percentage, 100)}%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-sm font-medium text-gray-900">
                                    {percentage.toFixed(1)}%
                                  </span>
                                </div>
                              </td>
                              <td className="whitespace-nowrap px-6 py-4">
                                {participant.hasProgress &&
                                  participant.targets.length > 0 && (
                                    <button
                                      onClick={() =>
                                        toggleParticipantExpansion(
                                          participant.userId,
                                        )
                                      }
                                      className="flex items-center gap-1 rounded-lg px-3 py-1 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                                    >
                                      {expandedParticipants.has(
                                        participant.userId,
                                      ) ? (
                                        <>
                                          <ChevronUp size={16} />
                                          <span>Hide Details</span>
                                        </>
                                      ) : (
                                        <>
                                          <ChevronDown size={16} />
                                          <span>View Details</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                              </td>
                            </tr>
                            {expandedParticipants.has(participant.userId) &&
                              participant.hasProgress &&
                              participant.targets.length > 0 && (
                                <tr>
                                  <td
                                    colSpan={6}
                                    className="bg-gray-50 px-6 py-4"
                                  >
                                    <div className="space-y-6">
                                      <h4 className="mb-3 text-sm font-semibold text-gray-700">
                                        Progress Details (
                                        {participant.targets.length} target
                                        {participant.targets.length > 1
                                          ? "s"
                                          : ""}
                                        )
                                      </h4>
                                      {participant.targets.map((target) => (
                                        <ProgressCard
                                          key={target.targetId}
                                          target={target}
                                          userId={participant.userId}
                                          onProgressSave={async () => {
                                            await loadProgress();
                                          }}
                                        />
                                      ))}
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
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-200 p-6">
              <h3 className="text-xl font-semibold text-gray-900">
                Add Employees
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedUserIds([]);
                  setSearchQuery("");
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="border-b border-gray-200 p-6">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search by name or email..."
              />
              {selectedUserIds.length > 0 && (
                <p className="mt-2 text-sm text-gray-600">
                  {selectedUserIds.length} employee
                  {selectedUserIds.length > 1 ? "s" : ""} selected
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {filteredUsers.length === 0 ? (
                <p className="py-8 text-center text-gray-500">
                  No employees available to add
                </p>
              ) : (
                <div className="space-y-2">
                  {filteredUsers.map((user: User) => (
                    <label
                      key={user.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg p-3 hover:bg-gray-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(user.id)}
                        onChange={() => toggleUserSelection(user.id)}
                        className="h-4 w-4 rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                      />
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                        <span className="font-semibold text-blue-600">
                          {user.firstName[0]}
                          {user.lastName[0]}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium capitalize text-gray-900">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="truncate text-sm text-gray-500">
                          {user.email}
                        </p>
                        {user.department && (
                          <p className="truncate text-xs capitalize text-gray-400">
                            {user.department}
                          </p>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-gray-200 p-6">
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedUserIds([]);
                  setSearchQuery("");
                }}
                className="rounded-lg px-4 py-2 text-gray-700 transition-colors hover:bg-gray-100"
                disabled={adding}
              >
                Cancel
              </button>
              <button
                onClick={handleAddEmployees}
                disabled={selectedUserIds.length === 0 || adding}
                className="rounded-lg bg-gray-900 px-4 py-2 text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {adding
                  ? "Adding..."
                  : `Add ${selectedUserIds.length} Employee${selectedUserIds.length > 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
