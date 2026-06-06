"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getProgramDetails, ProgramDetails } from "@/lib/programsApi";
import { ArrowLeft, Edit, Power } from "lucide-react";
import OverviewTab from "./tabs/OverviewTab";
import ParticipantsTab from "../../../components/ParticipantsTab";
import OfflineSalesTab from "./tabs/OfflineSalesTab";
import EndProgramModal from "@/components/programs/EndProgramModal";
import ProgramWalletTab from "../../../components/ProgramWalletTab";
import LoadingOverlay from "@/components/LoadingOverlay";
type TabType =
  | "Overview"
  | "Transactions"
  | "Participants"
  | "Offline Targets"
  | "Budget Usage";

export default function ProgramDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<ProgramDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("Overview");
  const [showEndProgramConfirm, setShowEndProgramConfirm] = useState(false);
  const [showEndProgramModal, setShowEndProgramModal] = useState(false);

  useEffect(() => {
    if (programId) {
      loadProgramDetails();
    }
  }, [programId]);

  const loadProgramDetails = async () => {
    try {
      setLoading(true);
      const data = await getProgramDetails(programId);
      setProgram(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Failed to load program details");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "DRAFT":
        return "bg-orange-100 text-orange-700 cursor-pointer hover:bg-orange-200";
      case "PUBLISHED":
        return "bg-emerald-100 text-emerald-700";
      case "ENDED":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const handleStatusClick = () => {
    if (program?.status === "DRAFT") {
      localStorage.setItem("draftProgramId", programId.toString());
      localStorage.setItem("draftProgramStatus", "DRAFT");
      router.push(`/programs/admin/create/`);
    }
  };

  const handleEndProgramClick = () => {
    setShowEndProgramConfirm(true);
  };

  const handleEndProgramConfirm = (confirm: boolean) => {
    setShowEndProgramConfirm(false);
    if (confirm) {
      setShowEndProgramModal(true);
    } else {
      setActiveTab("Participants");
    }
  };

  const handleEndProgramSuccess = () => {
    loadProgramDetails();
  };

  if (loading) {
    return (
      <LoadingOverlay message="Loading program details..." />
    );
  }

  if (error || !program) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <div className="text-red-600">{error || "Program not found"}</div>
        <button
          onClick={() => router.push("/programs/admin/viewPrograms")}
          className="rounded-lg bg-gray-900 px-4 py-2 text-white hover:bg-gray-800"
        >
          Back to Programs
        </button>
      </div>
    );
  }

  const tabs: TabType[] = [
    "Overview",
    "Transactions",
    "Participants",
    "Offline Targets",
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="container mx-auto max-w-7xl px-6 py-6">
          <button
            onClick={() => router.push("/programs/admin/viewPrograms")}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft size={20} />
            <span>Back</span>
          </button>

          <div className="flex items-start justify-between">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <h1 className="text-3xl font-bold text-gray-900">
                  {program.name}
                </h1>
                <span
                  onClick={handleStatusClick}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeColor(
                    program.status,
                  )}`}
                  title={
                    program.status === "DRAFT"
                      ? "Click to continue editing"
                      : ""
                  }
                >
                  {program.status === "PUBLISHED"
                    ? "Published"
                    : program.status.toLowerCase()}
                </span>
              </div>
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-700">
                    Program Type:
                  </span>
                  <span>{program.programType}</span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-700">
                    Departments:
                  </span>
                  <span>
                    {program.departmentNames &&
                    program.departmentNames.length > 0
                      ? program.departmentNames.join(", ")
                      : program.department || "N/A"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              {program.status === "PUBLISHED" && (
                <button
                  onClick={handleEndProgramClick}
                  className="flex items-center gap-2 rounded-lg border border-red-600 px-4 py-2 text-red-600 hover:bg-red-50"
                >
                  <Power size={18} />
                  End Program
                </button>
              )}
              <button
                onClick={() => {
                  if (program.status === "DRAFT") {
                    handleStatusClick();
                  } else {
                    router.push(
                      `/programs/admin/viewPrograms/${programId}/edit`,
                    );
                  }
                }}
                className="flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-white hover:bg-gray-800"
              >
                <Edit size={18} />
                {program.status === "DRAFT"
                  ? "Continue Editing"
                  : "Edit Program"}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6 flex gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap px-6 py-3 text-sm font-medium transition-all ${
                  activeTab === tab
                    ? "border-b-2 border-gray-900 text-gray-900"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="container mx-auto max-w-7xl px-6 py-8">
        {activeTab === "Overview" && (
          <OverviewTab program={program} onProgramUpdate={loadProgramDetails} />
        )}
        {activeTab === "Transactions" && (
          <ProgramWalletTab
            program={program}
            onProgramUpdate={loadProgramDetails}
          />
        )}
        {activeTab === "Participants" && <ParticipantsTab program={program} />}
        {activeTab === "Offline Targets" && (
          <OfflineSalesTab program={program} />
        )}
      </div>

      {/* Confirmation Dialog */}
      {showEndProgramConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-yellow-100">
                <Power className="text-yellow-600" size={28} />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900">
                  End Program Confirmation
                </h3>
                <p className="text-sm text-gray-500">
                  Please review before proceeding
                </p>
              </div>
            </div>

            <div className="mb-8 rounded-lg border border-yellow-200 bg-yellow-50 p-4">
              <p className="leading-relaxed text-gray-700">
                Have you reviewed all participants' reward points? This action
                will end the program and finalize all allocations. Click{" "}
                <span className="font-semibold">"Yes"</span> to continue or{" "}
                <span className="font-semibold">"No"</span> to review
                participants first.
              </p>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => handleEndProgramConfirm(false)}
                className="flex-1 rounded-lg border-2 border-gray-300 px-6 py-3 font-medium text-gray-700 transition-all hover:border-gray-400 hover:bg-gray-50"
              >
                No - Review Participants
              </button>
              <button
                onClick={() => handleEndProgramConfirm(true)}
                className="flex-1 rounded-lg bg-gray-900 px-6 py-3 font-medium text-white transition-all hover:bg-gray-800 hover:shadow-lg"
              >
                Yes - Continue to End Program
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Program Modal */}
      {program && (
        <EndProgramModal
          isOpen={showEndProgramModal}
          onClose={() => setShowEndProgramModal(false)}
          programId={programId}
          programName={program.name}
          managerIds={program.budget?.managerIds || []}
          participantIds={program.budget?.participantIds || []}
          onSuccess={handleEndProgramSuccess}
        />
      )}
    </div>
  );
}
