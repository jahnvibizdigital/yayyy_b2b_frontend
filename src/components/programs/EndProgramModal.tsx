"use client";

import { useState } from "react";
import { X, AlertTriangle } from "lucide-react";
import { endProgram } from "@/lib/programsApi";

interface EndProgramModalProps {
  isOpen: boolean;
  onClose: () => void;
  programId: number;
  programName: string;
  managerIds: number[];
  participantIds: number[];
  onSuccess: () => void;
}

export default function EndProgramModal({
  isOpen,
  onClose,
  programId,
  programName,
  managerIds,
  participantIds,
  onSuccess,
}: EndProgramModalProps) {
  const [isEnding, setIsEnding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleEndProgram = async () => {
    try {
      setIsEnding(true);
      setError(null);
      await endProgram(programId, {
        managerIds,
        participantIds,
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to end program");
    } finally {
      setIsEnding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="relative w-full max-w-xl rounded-xl bg-white p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-6 top-6 text-gray-400 transition-colors hover:text-gray-600"
          disabled={isEnding}
        >
          <X size={24} />
        </button>

        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle className="text-red-600" size={24} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">End Program</h2>
        </div>

        <div className="mb-8">
          <p className="mb-3 text-gray-600">
            Please click on confirm to End Program
          </p>
          <p className="mb-4 text-lg font-semibold text-gray-900">{programName}</p>
          <p className="mb-4 text-gray-600">
            This will finalize all points allocations and notify all participants
            and managers. This action cannot be undone.
          </p>
          <div className="mt-6 rounded-lg bg-gradient-to-br from-amber-50 to-orange-50 p-4 shadow-sm">
            <div className="flex justify-around text-center">
              <div>
                <p className="text-2xl font-bold text-amber-900">{participantIds.length}</p>
                <p className="text-sm text-amber-700">Participants</p>
              </div>
              <div className="h-auto w-px bg-amber-200"></div>
              <div>
                <p className="text-2xl font-bold text-amber-900">{managerIds.length}</p>
                <p className="text-sm text-amber-700">Managers</p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-700 shadow-sm">
            {error}
          </div>
        )}

        <div className="flex gap-4">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border-2 border-gray-300 px-6 py-3 font-medium text-gray-700 transition-colors hover:bg-gray-50"
            disabled={isEnding}
          >
            Cancel
          </button>
          <button
            onClick={handleEndProgram}
            className="flex-1 rounded-lg bg-red-600 px-6 py-3 font-medium text-white shadow-lg transition-all hover:bg-red-700 hover:shadow-xl disabled:bg-gray-400 disabled:shadow-none"
            disabled={isEnding}
          >
            {isEnding ? "Ending..." : "Confirm End Program"}
          </button>
        </div>
      </div>
    </div>
  );
}
