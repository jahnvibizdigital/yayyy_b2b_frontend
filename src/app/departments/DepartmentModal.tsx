"use client";
import React, { useState } from "react";

interface DepartmentModalProps {
  open: boolean;
  onClose: () => void;
  department: { name: string };
  setDepartment: (department: { name: string }) => void;
  onSave: (department: { name: string }) => Promise<void>;
  accessToken: string;
  isEditMode: boolean;
}

const DepartmentModal: React.FC<DepartmentModalProps> = ({
  open,
  onClose,
  department,
  setDepartment,
  onSave,
  isEditMode,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear error when modal is opened
  React.useEffect(() => {
    if (open) {
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!department.name.trim()) {
      setError("Department name is required");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSave({
        name: department.name.trim(),
      });
    } catch (err) {
      let errorMessage = `Failed to ${isEditMode ? "update" : "create"} department`;
      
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
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
        <h2 className="mb-4 text-lg font-semibold text-dark dark:text-white">
          {isEditMode ? "Edit Department" : "Add New Department"}
        </h2>
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-dark dark:text-white">
              Department Name *
            </label>
            <input
              type="text"
              value={department.name}
              onChange={(e) => setDepartment({ ...department, name: e.target.value })}
              className="w-full rounded-lg border border-stroke bg-gray-2 px-4 py-2.5 text-body-sm focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              placeholder="Enter department name"
              required
            />
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-700 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? "Saving..." : isEditMode ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DepartmentModal;
