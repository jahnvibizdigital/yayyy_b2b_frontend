"use client";

import { TrendingUp } from "lucide-react";
import { useState } from "react";
import { UserTargetProgress } from "@/lib/programsApi";

interface ProgressCardProps {
  target: UserTargetProgress;
  userPoints?: number;
  userId: number;
  onProgressSave: (
    userId: number,
    targetId: number,
    value: number,
  ) => Promise<void>;
}

export default function ProgressCard({
  target,
  userId,
  onProgressSave,
}: ProgressCardProps) {
  const [editValue, setEditValue] = useState<number>(target.achievedValue);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const getMilestoneProgress = () => {
    if (!target.milestones || target.milestones.length === 0) {
      return [];
    }

    // Sort milestones by percentage
    const sortedMilestones = [...target.milestones].sort(
      (a, b) => a.percentage - b.percentage,
    );

    return sortedMilestones.map((milestone) => ({
      value: milestone.percentage,
      reached: milestone.achieved,
      absoluteValue: milestone.absoluteValue,
      userPoints: milestone.userPoints,
    }));
  };

  const handleEdit = (value: string) => {
    const numValue = parseFloat(value) || 0;
    setEditValue(numValue);
    setIsEditing(true);
  };

  const milestones = getMilestoneProgress();

  return (
    <div className="space-y-4">
      {/* Header with Target Name and Stats */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-50 p-2">
            <TrendingUp className="text-blue-600" size={20} />
          </div>
          <div>
            <h4 className="text-base font-semibold capitalize text-gray-900">
              {target.targetName
                ? target.targetName.replace(/_/g, " ")
                : "Target"}
            </h4>
            <p className="text-sm text-gray-500">
              Target: {target.targetValue.toLocaleString()}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-blue-600">
            {target.percentage.toFixed(0)}%
          </div>
          <p className="text-xs text-gray-500">Complete</p>
          {target.userPoints !== null && target.userPoints !== undefined && (
            <div className="mt-1">
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                🎉 {target.userPoints} Points
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Circular Progress Indicator */}
      <div className="flex items-center gap-6">
        <div className="relative h-32 w-32 flex-shrink-0">
          <svg className="h-32 w-32 -rotate-90 transform">
            {/* Background circle */}
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="#e5e7eb"
              strokeWidth="12"
              fill="none"
            />
            {/* Progress circle */}
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="#3b82f6"
              strokeWidth="12"
              fill="none"
              strokeDasharray={`${2 * Math.PI * 56}`}
              strokeDashoffset={`${2 * Math.PI * 56 * (1 - target.percentage / 100)}`}
              strokeLinecap="round"
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">
                {target.percentage.toFixed(0)}%
              </div>
            </div>
          </div>
        </div>

        {/* Progress Bar with Milestones */}
        <div className="flex-1 space-y-3">
          <div className="relative">
            {/* Progress bar background */}
            <div className="h-3 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-500"
                style={{ width: `${Math.min(target.percentage, 100)}%` }}
              />
            </div>

            {/* Milestone markers */}
            {milestones.length > 0 && (
              <div className="absolute -top-1 left-0 right-0 flex justify-between">
                {milestones.map((milestone, idx) => (
                  <div
                    key={idx}
                    className="relative flex flex-col items-center"
                    style={{
                      position: "absolute",
                      left: `${milestone.value}%`,
                      transform: "translateX(-50%)",
                    }}
                  >
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                        milestone.reached
                          ? "border-blue-600 bg-blue-500"
                          : "border-gray-300 bg-white"
                      } transition-all duration-300`}
                    >
                      {milestone.reached && (
                        <div className="h-2 w-2 rounded-full bg-white" />
                      )}
                    </div>
                    <div className="absolute top-6 whitespace-nowrap text-center">
                      <span
                        className={`text-xs font-medium ${
                          milestone.reached ? "text-blue-600" : "text-gray-400"
                        }`}
                      >
                        {milestone.value}%
                      </span>
                      {milestone.userPoints > 0 && (
                        <span
                          className={`block text-xs ${
                            milestone.reached
                              ? "font-medium text-green-600"
                              : "text-gray-400"
                          }`}
                        >
                          {milestone.userPoints}pts
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          

          {/* Statistics */}
          <div className="grid grid-cols-2 gap-4 pt-18">
            <div className="rounded-lg bg-gray-50 p-3">
              <p className="mb-1 text-xs text-gray-500">Department Average</p>
              <p className="text-lg font-semibold text-gray-900">
                {target.departmentAveragePercentage.toFixed(1)}%
              </p>
            </div>
            {target.programOverallPercentage !== undefined && (
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="mb-1 text-xs text-gray-500">Program Average</p>
                <p className="text-lg font-semibold text-gray-900">
                  {target.programOverallPercentage.toFixed(1)}%
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
