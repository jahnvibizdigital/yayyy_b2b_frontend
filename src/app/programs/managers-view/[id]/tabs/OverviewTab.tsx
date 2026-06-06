"use client";

import { ProgramDetails } from "@/lib/programsApi";
import { Calendar, Users, Wallet, Target, Award } from "lucide-react";

interface OverviewTabProps {
  program: ProgramDetails;
}

export default function OverviewTab({ program }: OverviewTabProps) {
  const totalBudget = program.budget?.programBudget || 0;
  const usedBudget = program.budget?.budgetUsed || 0;
  const remainingBudget = program.budget?.remainingBudget || (totalBudget - usedBudget);
  const initialBudget = program.budget?.initialBudget || totalBudget;
  const budgetUsage =
    totalBudget > 0 ? Math.round((usedBudget / totalBudget) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Program Info Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Calendar className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Duration</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(program.startDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <p className="text-sm text-gray-500">
            {new Date(program.endDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Users className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Participants</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {program.budget?.participantIds.length || 0}
          </p>
          <p className="text-sm text-gray-500">employees</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Wallet className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Budget</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {totalBudget.toLocaleString("en-IN")}
          </p>
          <p className="text-sm text-gray-500">points</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2">
              <Target className="text-blue-600" size={20} />
            </div>
            <span className="text-sm text-gray-600">Target Scope</span>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {program.targets.targetScope || "Individual"}
          </p>
        </div>
      </div>

      {/* Budget Usage & Assigned Managers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Budget Usage */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-6 text-xl font-bold text-gray-900">Budget Usage</h2>

          <div className="mb-8">
            <h3 className="mb-4 text-5xl font-bold text-gray-900">
              {usedBudget.toLocaleString("en-IN")}
            </h3>
            <p className="text-base text-gray-500">
              of {totalBudget.toLocaleString("en-IN")} points used
            </p>
            <p className="mt-1 text-3xl font-semibold text-green-600">
              {budgetUsage}%
            </p>
          </div>

          <div className="relative mb-6">
            <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-green-600 transition-all duration-500 ease-out"
                style={{ width: `${Math.min(budgetUsage, 100)}%` }}
              ></div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="mb-2 text-lg font-semibold text-green-600">
                {remainingBudget.toLocaleString("en-IN")}
              </p>
              <p className="text-sm text-gray-500">Remaining</p>
            </div>
            <div>
              <p className="mb-2 text-lg font-semibold text-gray-900">
                {initialBudget.toLocaleString("en-IN")}
              </p>
              <p className="text-sm text-gray-500">Total Budget</p>
            </div>
          </div>
        </div>

        {/* Assigned Managers */}
        {program.budget && (
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="mb-2 text-xl font-bold text-gray-900">
              Assigned Managers
            </h2>
            <p className="mb-4 text-sm text-gray-600">
              Budget visibility:{" "}
              {program.budget.showBudgetToManagers ? "Enabled" : "Disabled"}
            </p>

            <div className="space-y-3">
              {program.budget.managerIds.slice(0, 5).map((id, index) => {
                const managerName =
                  program.budget?.managerNames?.[index] || `Manager ${id}`;
                const managerEmail =
                  program.budget?.managerEmails?.[index] ||
                  "No email available";
                return (
                  <div
                    key={id}
                    className="flex items-center gap-3 rounded-lg bg-gray-50 p-3"
                  >
                    <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-blue-100">
                      <Users className="text-blue-600" size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900">
                        {managerName}
                      </p>
                      <p className="truncate text-sm text-gray-600">
                        {managerEmail}
                      </p>
                      <p className="text-xs text-gray-400">ID: {id}</p>
                    </div>
                  </div>
                );
              })}
              {program.budget.managerIds.length > 5 && (
                <div className="py-2 text-center">
                  <span className="text-sm text-gray-600">
                    +{program.budget.managerIds.length - 5} more managers
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Targets & Metrics */}
      {program.targets.metrics.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-4 flex items-center text-xl font-bold text-gray-900">
            <Award className="mr-2 text-blue-600" size={24} />
            Targets & Metrics
          </h2>
          <div className="space-y-4">
            {program.targets.metrics.map((metric: any, index: number) => (
              <div
                key={index}
                className="rounded-lg border border-gray-200 p-4"
              >
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">
                      {metric.metricType}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Target: {metric.totalValue} {metric.unit}
                    </p>
                    <div className="mt-2 flex gap-4">
                      <span className="text-sm font-medium text-blue-600">
                        👤 {metric.userPoints} User Points
                      </span>
                      {metric.managerPoints > 0 && (
                        <span className="text-sm font-medium text-green-600">
                          👔 {metric.managerPoints} Manager Points
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
                      metric.partialAllowed
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {metric.partialAllowed ? "Partial Allowed" : "Full Only"}
                  </span>
                </div>

                {metric.milestones && metric.milestones.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-2 text-sm font-medium text-gray-700">
                      Milestones:
                    </p>
                    <div className="space-y-2">
                      {metric.milestones.map(
                        (milestone: any, mIndex: number) => (
                          <div
                            key={mIndex}
                            className="rounded bg-gray-50 p-3 text-sm"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-medium">
                                {milestone.percentage}% Complete
                              </span>
                              <div className="flex gap-4">
                                <span className="text-blue-600">
                                  👤 {milestone.userPoints} User pts
                                </span>
                                {milestone.rewardManager && (
                                  <span className="text-green-600">
                                    👔 {milestone.managerPoints} Manager pts
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
