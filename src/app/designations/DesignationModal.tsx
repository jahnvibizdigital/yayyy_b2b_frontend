"use client";
import React, { useState, useEffect } from "react";

interface DesignationModalProps {
  open: boolean;
  onClose: () => void;
  designation: { name: string };
  setDesignation: (designation: { name: string }) => void;
  onSave: (designation: { name: string }) => Promise<void>;
  accessToken: string;
  isEditMode: boolean;
}

export default function DesignationModal({
  open,
  onClose,
  designation,
  setDesignation,
  onSave,
  isEditMode,
}: DesignationModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  const handleSave = async () => {
    if (!designation.name.trim()) {
      setError("Designation name is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSave({
        name: designation.name.trim(),
      });
    } catch (err) {
      let errorMessage = `Failed to ${isEditMode ? "update" : "create"} designation`;
      
      if (err instanceof Error) {
        // Check if the error message is a JSON string from the API
        try {
          const errorData = JSON.parse(err.message);
          if (errorData.message) {
            errorMessage = errorData.message;
          } else if (errorData.error) {
            errorMessage = errorData.error;
          }
        } catch {
          // If not JSON, use the message as is
          errorMessage = err.message;
        }
      } else if (typeof err === 'string') {
        errorMessage = err;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="mx-4 w-full max-w-md rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {isEditMode ? "Edit Designation" : "Add New Designation"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            disabled={loading}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Designation Name *
            </label>
            <input
              type="text"
              value={designation.name}
              onChange={(e) => setDesignation({ ...designation, name: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              placeholder="Enter designation name"
              disabled={loading}
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
            disabled={loading || !designation.name.trim()}
          >
            {loading ? "Saving..." : isEditMode ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
