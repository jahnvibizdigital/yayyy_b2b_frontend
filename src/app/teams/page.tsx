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
import { cn } from "@/lib/utils";
import {
  fetchTeams,
  createTeam,
  updateTeam,
  deleteTeam,
} from "@/lib/teamsApi";
import { Team } from "@/types/team";
import LoadingOverlay from "@/components/LoadingOverlay";
import ConfirmModal from "@/components/ConfirmModal";
import TeamModal from "./TeamModal";

export default function ProgramTypesPage() {
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [newTeam, setNewTeam] = useState<{ name: string; userIds: number[] }>({
    name: "",
    userIds: [],
  });
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingTeam, setDeletingTeam] = useState<{ [key: string]: boolean }>({});
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    teamId: string | null;
    teamName: string;
  }>({
    isOpen: false,
    teamId: null,
    teamName: "",
  });

  const accessToken = localStorage.getItem("accessToken") || "";
  const tenantId = Number(localStorage.getItem("tenantId"));

  // Load teams
  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTeams(accessToken, tenantId);
      setTeams(data || []);
    } catch (err) {
      setError("Failed to fetch teams");
      console.error("Error fetching teams:", err);
    } finally {
      setLoading(false);
    }
  };

  // Delete team function
  const handleDeleteTeam = async (teamId: string) => {
    if (!teamId) return;

    setDeletingTeam((prev) => ({ ...prev, [teamId]: true }));
    setError(null);

    try {
      await deleteTeam(teamId, accessToken);
      setTeams((prevTeams) => prevTeams.filter((team) => team.id?.toString() !== teamId));
      setDeleteConfirmModal({ isOpen: false, teamId: null, teamName: "" });
    } catch (err) {
      setError(
        `Failed to delete team: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    } finally {
      setDeletingTeam((prev) => ({ ...prev, [teamId]: false }));
    }
  };

  // Open delete confirmation modal
  const openDeleteConfirmation = (team: Team) => {
    setDeleteConfirmModal({
      isOpen: true,
      teamId: team.id?.toString() || null,
      teamName: team.name || "this team",
    });
  };

  // Close delete confirmation modal
  const closeDeleteConfirmation = () => {
    setDeleteConfirmModal({ isOpen: false, teamId: null, teamName: "" });
  };

  // Open edit modal
  const openEditModal = (team: Team) => {
    setNewTeam({
      name: team.name || "",
      userIds: team.userIds || [],
    });
    setEditingTeamId(team.id?.toString() || null);
    setIsEditMode(true);
    setShowModal(true);
    document.body.style.overflow = 'hidden';
  };

  // Close modal and reset states
  const closeModal = () => {
    setShowModal(false);
    setIsEditMode(false);
    setEditingTeamId(null);
    setNewTeam({
      name: "",
      userIds: [],
    });
    document.body.style.overflow = 'unset';
  };

  // Filter teams based on search
  const filteredTeams = teams.filter((team) => {
    const matchesSearch = team.name.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  const handleTeamSave = async (savedTeam: { name: string; userIds: number[] }) => {
    try {
      if (isEditMode && editingTeamId) {
        // Edit existing team
        const updatedTeam = await updateTeam(editingTeamId, {
          name: savedTeam.name,
          userIds: savedTeam.userIds,
        }, accessToken);
        setTeams((prevTeams) =>
          prevTeams.map((team) => (team.id?.toString() === editingTeamId ? updatedTeam : team))
        );
      } else {
        // Create new team
        const createdTeam = await createTeam({
          name: savedTeam.name,
          userIds: savedTeam.userIds,
        }, accessToken);
        setTeams((prevTeams) => [...prevTeams, createdTeam]);
      }
      closeModal();
    } catch (err) {
      console.error("Failed to save team:", err);
      throw err;
    }
  };

  return (
    <>
      <Breadcrumb pageName="Manage Teams" />
      
      {/* Team Modal */}
      <TeamModal
        open={showModal}
        onClose={closeModal}
        team={newTeam}
        setTeam={(team) => setNewTeam(team)}
        onSave={handleTeamSave}
        accessToken={accessToken}
        isEditMode={isEditMode}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirmModal.isOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={() =>
          deleteConfirmModal.teamId &&
          handleDeleteTeam(deleteConfirmModal.teamId)
        }
        title="Delete Team"
        message={
          <>
            Are you sure you want to delete{" "}
            <strong>{deleteConfirmModal.teamName}</strong>? This action cannot
            be undone and will permanently remove the team.
          </>
        }
        confirmText="Delete Team"
        cancelText="Cancel"
        type="danger"
        isLoading={
          deleteConfirmModal.teamId
            ? deletingTeam[deleteConfirmModal.teamId] || false
            : false
        }
      />

      <div
        className={cn(
          "grid rounded-[10px] bg-white px-7.5 pb-4 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card"
        )}
      >
        <h2 className="mb-4 text-body-2xlg font-bold text-dark dark:text-white">
          Teams
        </h2>
        <div className="w-full overflow-x-auto">
          {/* Controls Row */}
          <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            {/* Left side: Search */}
            <div className="flex flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center">
              <div className="relative flex items-center">
                <input
                  type="text"
                  placeholder="Search teams..."
                  className="w-80 rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 pr-10 text-body-sm shadow-sm transition-all duration-200 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:border-primary"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <span className="pointer-events-none absolute right-3 text-gray-500 dark:text-gray-400">
                  <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
                    <path
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"
                    />
                  </svg>
                </span>
              </div>
            </div>
            
            {/* Right side: Action buttons */}
            <div className="flex w-full gap-3 sm:w-auto">
              <button
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-6 py-2.5 font-medium text-white shadow-sm transition-all duration-200 hover:bg-primary/90 focus:ring-2 focus:ring-primary/20 sm:flex-initial"
                onClick={() => {
                  setIsEditMode(false);
                  setEditingTeamId(null);
                  setNewTeam({
                    name: "",
                    userIds: [],
                  });
                  setShowModal(true);
                  document.body.style.overflow = 'hidden';
                }}
              >
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
                  <path
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 5v14M5 12h14"
                  />
                </svg>
                Add Team
              </button>
            </div>
          </div>

          {loading && <LoadingOverlay />}
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Loading overlay for delete operations */}
          {Object.values(deletingTeam).some(Boolean) && (
            <LoadingOverlay message="🗑️ Deleting team..." />
          )}

          <div className="rounded-lg border border-stroke bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-stroke bg-gray-50 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800/50">
                  <TableHead className="h-12 px-4 text-left font-semibold text-dark dark:text-white">
                    Team Name
                  </TableHead>
                  <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                    Members Count
                  </TableHead>
                  <TableHead className="h-12 px-4 text-center font-semibold text-dark dark:text-white">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTeams.map((team, idx) => (
                  <TableRow
                    className="border-b border-stroke transition-colors duration-150 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50"
                    key={team.id || idx}
                  >
                    <TableCell className="h-14 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-medium text-primary">
                          {team.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="font-medium text-dark dark:text-white">
                          {team.name}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="h-14 px-4 text-center text-body-sm text-gray-600 dark:text-gray-300">
                      <span className="inline-flex rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/20 dark:text-blue-400">
                        {team.userIds?.length || 0} members
                      </span>
                    </TableCell>
                    <TableCell className="h-14 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-gray-600 transition-colors duration-150 hover:bg-blue-50 hover:text-blue-600 dark:text-gray-400 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                          title="Edit"
                          onClick={() => openEditModal(team)}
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
                          onClick={() => openDeleteConfirmation(team)}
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
                {filteredTeams.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={3} className="h-32 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                          </svg>
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2 dark:text-white">No teams found</h3>
                        <p className="text-gray-500 dark:text-gray-400">Get started by creating your first team</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </>
  );
}
