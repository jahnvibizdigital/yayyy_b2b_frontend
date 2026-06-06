"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getProgramDetails, ProgramDetails } from "@/lib/programsApi";
import { ArrowLeft } from "lucide-react";
import OverviewTab from "./tabs/OverviewTab";
import MyProgressTab from "./tabs/MyProgressTab";
import MySalesTab from "./tabs/MySalesTab";

type TabType = "Overview" | "My Progress" | "My Submissions";

export default function UserProgramDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const programId = Number(params?.id);

  const [program, setProgram] = useState<ProgramDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>("Overview");

  useEffect(() => {
    if (programId) {
      loadProgramDetails();
    }
  }, [programId]);

  const loadProgramDetails = async () => {
    try {
      setLoading(true);
      const programData = await getProgramDetails(programId);
      setProgram(programData);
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
        return "bg-orange-100 text-orange-700";
      case "PUBLISHED":
        return "bg-green-100 text-green-700";
      case "ENDED":
        return "bg-gray-100 text-gray-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading program details...</div>
      </div>
    );
  }

  if (error || !program) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <div className="text-red-600">{error || "Program not found"}</div>
        <button
          onClick={() => router.push("/programs/users-view")}
          className="rounded-lg bg-gray-900 px-4 py-2 text-white hover:bg-gray-800"
        >
          Back to Programs
        </button>
      </div>
    );
  }

  const tabs: TabType[] = ["Overview", "My Progress", "My Submissions"];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white">
        <div className="container mx-auto max-w-7xl px-6 py-6">
          <button
            onClick={() => router.push("/programs/users-view")}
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
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeColor(
                    program.status,
                  )}`}
                >
                  {program.status}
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
                <span>•</span>
                <span>
                  {new Date(program.startDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  -{" "}
                  {new Date(program.endDate).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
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
        {activeTab === "Overview" && <OverviewTab program={program} />}
        {activeTab === "My Progress" && (
          <MyProgressTab programId={program.programId} />
        )}
        {activeTab === "My Submissions" && (
          <MySalesTab programId={program.programId} />
        )}
      </div>
    </div>
  );
}
