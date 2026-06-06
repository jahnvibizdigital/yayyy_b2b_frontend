"use client";
import React, { useState, useEffect } from "react";
import { User } from "@/types/user";
import { fetchUsers } from "@/lib/usersApi";
import LoadingOverlay from "@/components/LoadingOverlay";

interface TeamModalProps {
  open: boolean;
  onClose: () => void;
  team: { name: string; userIds: number[] };
  setTeam: (team: { name: string; userIds: number[] }) => void;
  onSave: (team: { name: string; userIds: number[] }) => Promise<void>;
  accessToken: string;
  isEditMode: boolean;
}

export default function TeamModal({
  open,
  onClose,
  team,
  setTeam,
  onSave,
  accessToken,
  isEditMode,
}: TeamModalProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLoading(true);
      setError(null);
      fetchUsers(accessToken, 0, 100)
        .then((data) => {
          // Handle paginated response - extract content array
          // @ts-ignore
          const usersList = data?.content || data || [];
          setUsers(usersList);
        })
        .catch((err) => {
          setError("Failed to fetch users");
          console.error("Error fetching users:", err);
        })
        .finally(() => setLoading(false));
    }
  }, [open, accessToken]);

  const handleSave = async () => {
    if (!team.name.trim()) {
      setError("Team name is required");
      return;
    }
    if (team.userIds.length === 0) {
      setError("Please select at least one member");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSave(team);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save team");
    } finally {
      setSaving(false);
    }
  };

  const handleUserToggle = (userId: number) => {
    const updatedUserIds = team.userIds.includes(userId)
      ? team.userIds.filter(id => id !== userId)
      : [...team.userIds, userId];
    
    setTeam({ ...team, userIds: updatedUserIds });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-lg shadow-xl dark:bg-gray-800">
        <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {isEditMode ? "Edit Team" : "Add New Team"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Team Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Team Name *
            </label>
            <input
              type="text"
              value={team.name}
              onChange={(e) => setTeam({ ...team, name: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              placeholder="Enter team name"
              disabled={saving}
            />
          </div>

          {/* Members */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Members * ({team.userIds.length} selected)
            </label>
            {loading ? (
              <LoadingOverlay message="Loading users..." />
            ) : (
              <div className="border border-gray-300 rounded-lg max-h-60 overflow-y-auto dark:border-gray-600">
                {users.map((user) => (
                  <label
                    key={user.id}
                    className="flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 dark:hover:bg-gray-700 dark:border-gray-600"
                  >
                    <input
                      type="checkbox"
                      checked={team.userIds.includes(Number(user.id))}
                      onChange={() => handleUserToggle(Number(user.id))}
                      className="mr-3 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                      disabled={saving}
                    />
                    <div className="flex items-center gap-3 flex-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                        {`${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {`${user.firstName || ""} ${user.lastName || ""}`.trim()}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
                {users.length === 0 && (
                  <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                    No users available
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-200 p-6 dark:border-gray-700">
          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
          >
            {saving && (
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            )}
            {isEditMode ? "Update Team" : "Create Team"}
          </button>
        </div>
      </div>
    </div>
  );
}
