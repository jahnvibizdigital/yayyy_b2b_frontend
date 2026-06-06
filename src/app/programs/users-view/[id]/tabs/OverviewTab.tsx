"use client";

import { ProgramDetails } from "@/lib/programsApi";
import {
  Calendar,
  Users,
  Wallet,
  Target,
  Award,
  Bell,
  CheckCircle,
} from "lucide-react";

interface OverviewTabProps {
  program: ProgramDetails;
}

export default function OverviewTab({ program }: OverviewTabProps) {
  const totalBudget = program.budget?.programBudget || 0;
  const usedBudget = 0; // TBD: Backend needs to provide this
  const remainingBudget = totalBudget - usedBudget;
  const budgetUsage =
    totalBudget > 0 ? Math.round((usedBudget / totalBudget) * 100) : 0;

  const showBudget = program.budget?.showBudgetToManagers || false;

  return (
    <div className="space-y-6">
      {/* Program Info Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3">
              <Calendar className="text-blue-600" size={24} />
            </div>
            <span className="text-sm font-medium text-gray-600">
              Program Duration
            </span>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(program.startDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
          <p className="mb-2 text-sm text-gray-500">to</p>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(program.endDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3">
              <Users className="text-blue-600" size={24} />
            </div>
            <span className="text-sm font-medium text-gray-600">
              Total Participants
            </span>
          </div>
          <p className="text-4xl font-bold text-gray-900">
            {program.budget?.participantIds.length || 0}
          </p>
          <p className="mt-1 text-sm text-gray-500">enrolled employees</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-3 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3">
              <Target className="text-blue-600" size={24} />
            </div>
            <span className="text-sm font-medium text-gray-600">
              Target Scope
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {program.targets.targetScope || "Individual"}
          </p>
          <p className="mt-1 text-sm text-gray-500">achievement basis</p>
        </div>
      </div>

      {/* Description */}
      {program.description && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-xl font-bold text-gray-900">
            About This Program
          </h2>
          <p className="leading-relaxed text-gray-700">{program.description}</p>
        </div>
      )}

      {/* Program Targets - Tabular Structure */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900">
          <Target className="text-blue-600" size={24} />
          Program Targets
        </h2>
        {program.targets?.metrics && program.targets.metrics.length > 0 ? (
          <div className="overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                    Metric
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                    Target
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                    Unit
                  </th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                    Partial
                  </th>
                </tr>
              </thead>
              <tbody>
                {program.targets.metrics.map((metric, index) => (
                  <tr
                    key={index}
                    className="transition-colors hover:bg-gray-50"
                  >
                    <td className="px-4 py-4 font-medium text-gray-900">
                      {metric.metricType.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-4 font-semibold text-gray-900">
                      {metric.totalValue.toLocaleString()}
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                        {metric.unit}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      {metric.partialAllowed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
                          <CheckCircle size={16} />
                          Yes
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600">
                          No
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-8 text-center text-gray-500">No targets defined</p>
        )}
      </div>

      {/* Milestones */}
      {program.targets?.metrics && program.targets.metrics.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900">
            <Award className="text-blue-600" size={24} />
            Milestones & Rewards
          </h2>
          <div className="space-y-6">
            {program.targets.metrics.map((metric: any, metricIndex: number) => (
              <div key={metricIndex}>
                <h3 className="mb-3 text-base font-semibold text-gray-900">
                  {metric.metricType.replace(/_/g, " ")}
                </h3>
                {metric.milestones && metric.milestones.length > 0 ? (
                  <div className="overflow-hidden">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                            Milestone
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                            Target
                          </th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">
                            Rewards
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {metric.milestones.map(
                          (milestone: any, milestoneIndex: number) => (
                            <tr
                              key={milestoneIndex}
                              className="transition-colors hover:bg-gray-50"
                            >
                              <td className="px-4 py-4">
                                <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-700">
                                  {milestone.percentage}%
                                </span>
                              </td>
                              <td className="px-4 py-4 font-semibold text-gray-900">
                                {(
                                  (metric.totalValue * milestone.percentage) /
                                  100
                                ).toLocaleString()}{" "}
                                <span className="text-sm text-gray-600">
                                  {metric.unit}
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-700">
                                  <Award size={16} />
                                  {milestone.userPoints.toLocaleString()}
                                </span>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="py-4 text-center text-gray-500">
                    No milestones defined
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notifications */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-gray-900">
          <Bell className="text-blue-600" size={24} />
          Notification Settings
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {program.notifications?.map((notification) => (
            <div
              key={notification.id}
              className={`flex items-center justify-between rounded-xl border-2 p-4 transition-all ${
                notification.enabled
                  ? "border-blue-300 bg-gradient-to-br from-blue-50 to-white shadow-sm"
                  : "border-gray-200 bg-gray-50"
              }`}
            >
              <div className="flex items-center gap-3">
                {notification.enabled ? (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                    <CheckCircle className="text-blue-600" size={20} />
                  </div>
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-gray-300 bg-white">
                    <div className="h-3 w-3 rounded-full bg-gray-300"></div>
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-900">
                    {notification.event.replace(/_/g, " ")}
                  </p>
                  {notification.daysBefore && (
                    <p className="text-xs text-gray-600">
                      {notification.daysBefore} days before
                    </p>
                  )}
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  notification.enabled
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-200 text-gray-600"
                }`}
              >
                {notification.enabled ? "Active" : "Inactive"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
