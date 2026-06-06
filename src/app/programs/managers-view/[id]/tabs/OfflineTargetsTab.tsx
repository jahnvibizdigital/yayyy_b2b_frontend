"use client";

import { useState, useEffect, useRef } from "react";
import Toast from "@/components/Toast";
import {
  ProgramDetails,
  submitOfflineTarget,
  getProgramTargets,
  ProgramTarget,
  getManagerSubmissions,
  ManagerSubmission,
} from "@/lib/programsApi";
import {
  Plus,
  User,
  Target,
  Calendar,
  FileText,
  CheckCircle,
  AlertCircle,
  X,
  RefreshCw,
  ExternalLink,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface OfflineTargetsTabProps {
  program: ProgramDetails;
}

export default function OfflineTargetsTab({ program }: OfflineTargetsTabProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedTargetId, setSelectedTargetId] = useState<number | null>(null);
  const [amount, setAmount] = useState<string>("");
  const [saleDate, setSaleDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [proofUrl, setProofUrl] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [programTargets, setProgramTargets] = useState<ProgramTarget[]>([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [submissions, setSubmissions] = useState<ManagerSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [showParticipantDropdown, setShowParticipantDropdown] = useState(false);
  const [participantSearch, setParticipantSearch] = useState("");
  const participantDropdownRef = useRef<HTMLDivElement>(null);

  // Toast state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const participants = program.budget?.participantIds || [];
  const participantNames = program.budget?.participantNames || [];
  const participantEmails = program.budget?.participantEmails || [];

  // Get selected participant details
  const selectedParticipantIndex = participants.findIndex(id => id === selectedUserId);
  const selectedParticipantName = selectedParticipantIndex >= 0 
    ? participantNames[selectedParticipantIndex] 
    : null;
  const selectedParticipantEmail = selectedParticipantIndex >= 0 
    ? participantEmails[selectedParticipantIndex] 
    : null;

  // Filter participants based on search
  const filteredParticipants = participants.filter((userId, index) => {
    const name = participantNames[index] || '';
    const email = participantEmails[index] || '';
    const searchLower = participantSearch.toLowerCase();
    return (
      name.toLowerCase().includes(searchLower) ||
      email.toLowerCase().includes(searchLower) ||
      userId.toString().includes(searchLower)
    );
  });

  useEffect(() => {
    if (showAddModal) {
      fetchProgramTargets();
    }
  }, [showAddModal, program.programId]);

  useEffect(() => {
    fetchSubmissions();
  }, [program.programId, currentPage, pageSize]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (participantDropdownRef.current && !participantDropdownRef.current.contains(event.target as Node)) {
        setShowParticipantDropdown(false);
      }
    };

    if (showParticipantDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showParticipantDropdown]);

  const fetchSubmissions = async () => {
    try {
      setLoadingSubmissions(true);
      const response = await getManagerSubmissions(
        program.programId,
        currentPage,
        pageSize,
      );
      setSubmissions(response.content);
      setTotalPages(response.totalPages);
      setTotalElements(response.totalElements);
    } catch (err: any) {
      console.error("Failed to fetch submissions:", err);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const fetchProgramTargets = async () => {
    try {
      setLoadingTargets(true);
      const targets = await getProgramTargets(program.programId);
      setProgramTargets(targets);
    } catch (err: any) {
      setError(err.message || "Failed to fetch program targets");
    } finally {
      setLoadingTargets(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedUserId) {
      setError("Please select a participant");
      return;
    }

    if (!selectedTargetId) {
      setError("Please select a target");
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (!saleDate) {
      setError("Please select a date");
      return;
    }

    // Validate date is within program duration
    const selectedDate = new Date(saleDate);
    const startDate = new Date(program.startDate);
    const endDate = new Date(program.endDate);
    
    if (selectedDate < startDate || selectedDate > endDate) {
      setError(`Achievement date must be between ${startDate.toLocaleDateString()} and ${endDate.toLocaleDateString()}`);
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      await submitOfflineTarget({
        programId: program.programId,
        targetId: selectedTargetId,
        userId: selectedUserId,
        amount: parseFloat(amount),
        saleDate: saleDate,
        notes: notes || undefined,
        proofUrl: proofUrl || null,
      });

      // Refresh submissions list
      await fetchSubmissions();

      // Reset form
      setSelectedUserId(null);
      setSelectedTargetId(null);
      setAmount("");
      setSaleDate("");
      setNotes("");
      setProofUrl("");

      // Close modal immediately
      setShowAddModal(false);

      // Show success toast
      setToastMessage("Offline target submitted successfully!");
      setToastType("success");
      setShowToast(true);
    } catch (err: any) {
      // Close modal immediately
      setShowAddModal(false);

      // Show error toast with API message
      setToastMessage(err.message || "Failed to submit offline target");
      setToastType("error");
      setShowToast(true);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelectedUserId(null);
    setSelectedTargetId(null);
    setAmount("");
    setSaleDate("");
    setNotes("");
    setProofUrl("");
    setError(null);
    setSuccess(null);
    setParticipantSearch("");
    setShowParticipantDropdown(false);
  };

  const handleClose = () => {
    resetForm();
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      <Toast
        show={showToast}
        message={toastMessage}
        type={toastType}
        onClose={() => setShowToast(false)}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Offline Targets</h2>
          <p className="text-sm text-gray-600">
            Submit offline target achievements for participants
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          disabled={program.status !== "PUBLISHED"}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400 disabled:opacity-50"
          title={
            program.status !== "PUBLISHED"
              ? "Program must be published to add offline targets"
              : ""
          }
        >
          <Plus size={20} />
          Add Offline Target
        </button>
      </div>

      {/* Submissions List */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-gray-900">
              Submitted Targets
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              Track all offline target submissions for participants
            </p>
          </div>
          {totalElements > 0 && (
            <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800">
              {totalElements} total submissions
            </span>
          )}
        </div>

        {loadingSubmissions ? (
          <div className="rounded-lg bg-gray-50 py-12 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
            <p className="mt-4 text-gray-500">Loading submissions...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="rounded-lg bg-gray-50 py-12 text-center">
            <Target className="mx-auto h-12 w-12 text-gray-300" />
            <p className="mt-4 text-sm font-medium text-gray-900">
              No submissions yet
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Add your first offline target submission above
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-hidden rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr className="border-b border-gray-200">
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Participant
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Target
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Points
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Notes
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                        Proof
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 bg-white">
                    {submissions.map((submission) => (
                      <tr
                        key={submission.id}
                        className="transition-colors hover:bg-gray-50"
                      >
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                              <User className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {submission.userName ||
                                  `User ID: ${submission.userId}`}
                              </div>
                              {submission.userEmail && (
                                <div className="text-xs text-gray-500">
                                  {submission.userEmail}
                                </div>
                              )}
                              <div className="text-xs text-gray-400">
                                ID: {submission.userId}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {submission.targetName ||
                            programTargets
                              .find((t) => t.id === submission.targetId)
                              ?.name?.replace(/_/g, " ") ||
                            `Target ID: ${submission.targetId}`}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm font-semibold text-gray-900">
                          {submission.amount.toLocaleString()}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                            {submission.points || 0} pts
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600">
                          {new Date(submission.saleDate).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            },
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              submission.status === "Approved"
                                ? "bg-green-100 text-green-800"
                                : submission.status === "Rejected"
                                  ? "bg-red-100 text-red-800"
                                  : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {submission.status || "Pending"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {submission.notes ? (
                            <span
                              className="block max-w-xs truncate text-sm text-gray-600"
                              title={submission.notes}
                            >
                              {submission.notes}
                            </span>
                          ) : (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          {submission.proofUrl ? (
                            <a
                              href={submission.proofUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                            >
                              <ExternalLink className="h-4 w-4" />
                              View
                            </a>
                          ) : (
                            <span className="text-sm text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
            {totalElements > 0 && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                <div className="text-sm text-gray-600">
                  Showing{" "}
                  <span className="font-medium">
                    {currentPage * pageSize + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min((currentPage + 1) * pageSize, totalElements)}
                  </span>{" "}
                  of <span className="font-medium">{totalElements}</span>{" "}
                  submissions
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(0, prev - 1))
                    }
                    disabled={currentPage === 0}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      currentPage === 0
                        ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>
                  <span className="text-sm text-gray-600">
                    Page {currentPage + 1} of {totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(totalPages - 1, prev + 1),
                      )
                    }
                    disabled={currentPage === totalPages - 1 || totalPages <= 1}
                    className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                      currentPage === totalPages - 1 || totalPages <= 1
                        ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
                        : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-2xl rounded-xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-2xl font-bold text-gray-900">
                Add Offline Target
              </h3>
              <button
                onClick={handleClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            {success && (
              <div className="mb-6 flex items-center gap-3 rounded-lg bg-green-50 p-4">
                <CheckCircle className="text-green-600" size={20} />
                <p className="text-sm font-medium text-green-900">{success}</p>
              </div>
            )}

            {error && (
              <div className="mb-6 flex items-center gap-3 rounded-lg bg-red-50 p-4">
                <AlertCircle className="text-red-600" size={20} />
                <p className="text-sm font-medium text-red-900">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Participant <span className="text-red-500">*</span>
                </label>
                <div className="relative" ref={participantDropdownRef}>
                  <div
                    onClick={() => setShowParticipantDropdown(!showParticipantDropdown)}
                    className="w-full cursor-pointer rounded-lg border border-gray-300 px-4 py-2 focus-within:ring-2 focus-within:ring-blue-500"
                  >
                    {selectedUserId ? (
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                          <User className="h-4 w-4 text-blue-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {selectedParticipantName || `User ${selectedUserId}`}
                          </div>
                          {selectedParticipantEmail && (
                            <div className="text-xs text-gray-500 truncate">
                              {selectedParticipantEmail} • ID: {selectedUserId}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-500">Select a participant</span>
                    )}
                  </div>

                  {showParticipantDropdown && (
                    <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg">
                      <div className="p-2 border-b border-gray-200">
                        <input
                          type="text"
                          value={participantSearch}
                          onChange={(e) => setParticipantSearch(e.target.value)}
                          placeholder="Search by name, email, or ID..."
                          className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                      <div className="max-h-60 overflow-y-auto">
                        {filteredParticipants.length === 0 ? (
                          <div className="px-4 py-8 text-center text-sm text-gray-500">
                            No participants found
                          </div>
                        ) : (
                          filteredParticipants.map((userId) => {
                            const index = participants.indexOf(userId);
                            const name = participantNames[index] || `User ${userId}`;
                            const email = participantEmails[index];
                            return (
                              <div
                                key={userId}
                                onClick={() => {
                                  setSelectedUserId(userId);
                                  setShowParticipantDropdown(false);
                                  setParticipantSearch("");
                                }}
                                className={`flex items-center gap-2 px-4 py-3 cursor-pointer transition-colors hover:bg-blue-50 ${
                                  selectedUserId === userId ? 'bg-blue-50' : ''
                                }`}
                              >
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 flex-shrink-0">
                                  <User className="h-4 w-4 text-blue-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium text-gray-900 truncate">
                                    {name}
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    {email || 'No email'} • ID: {userId}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Target Metric <span className="text-red-500">*</span>
                </label>
                {loadingTargets ? (
                  <div className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2">
                    <RefreshCw className="h-4 w-4 animate-spin text-gray-400" />
                    <span className="text-sm text-gray-500">
                      Loading targets...
                    </span>
                  </div>
                ) : (
                  <select
                    value={selectedTargetId || ""}
                    onChange={(e) =>
                      setSelectedTargetId(Number(e.target.value))
                    }
                    required
                    disabled={programTargets.length === 0}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                  >
                    <option value="">Select a target metric</option>
                    {programTargets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name.replace(/_/g, " ")}
                        {target.unit && ` (${target.unit})`}
                        {target.totalValue && ` - Target: ${target.totalValue}`}
                      </option>
                    ))}
                  </select>
                )}
                {programTargets.length === 0 && !loadingTargets && (
                  <p className="mt-1 text-xs text-orange-600">
                    No targets found for this program
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Amount <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  placeholder="Enter achieved amount"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Achievement Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  required
                  min={program.startDate}
                  max={program.endDate}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Must be between {new Date(program.startDate).toLocaleDateString()} and {new Date(program.endDate).toLocaleDateString()}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any additional notes or context"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Proof URL (Optional)
                </label>
                <input
                  type="url"
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                  placeholder="https://example.com/proof.jpg"
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Target"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
