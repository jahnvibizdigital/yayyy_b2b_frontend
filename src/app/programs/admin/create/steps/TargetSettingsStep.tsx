"use client";

import { useState, useEffect } from "react";
import {
  updateProgramTargets,
  getProgramDetails,
  updateProgramAllocationRule,
} from "@/lib/programsApi";

interface TargetSettingsStepProps {
  onNext: () => void;
  onBack: () => void;
  programId: string | null;
}

interface Milestone {
  id: string;
  percentageOfTarget: number | "";
  userPoints: number | "";
  managerPoints: number | "";
}

interface Metric {
  id: string;
  name: string;
  unit: string;
  totalTarget: number | "";
  userPoints: number | "";
  managerPoints: number | "";
  partialAchievementAllowed: boolean;
  milestones: Milestone[];
  rewardManagers: boolean;
  rewardManagersOnMilestones: boolean; // Add this new property
}

const DEFAULT_METRICS = [
  { id: "sales_revenue", name: "Sales Revenue", unit: "₹" },
  { id: "units_sold", name: "Units Sold", unit: "units" },
  { id: "leads_generated", name: "Leads Generated", unit: "leads" },
];

export default function TargetSettingsStep({
  onNext,
  onBack,
  programId,
}: TargetSettingsStepProps) {
  const [targetType, setTargetType] = useState<"individual" | "department">(
    "individual",
  );
  const [selectedMetrics, setSelectedMetrics] = useState<Metric[]>([]);
  const [availableCustomMetrics, setAvailableCustomMetrics] = useState<
    typeof DEFAULT_METRICS
  >([]);
  const [showCustomMetric, setShowCustomMetric] = useState(false);
  const [customMetricName, setCustomMetricName] = useState("");
  const [customMetricUnit, setCustomMetricUnit] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load program data if editing draft
  useEffect(() => {
    const loadProgramData = async () => {
      if (!programId) return;

      setIsLoading(true);
      try {
        const programDetails = await getProgramDetails(parseInt(programId));

        if (programDetails.targets && programDetails.targets.targetScope) {
          // Set target type
          setTargetType(
            programDetails.targets.targetScope === "INDIVIDUAL"
              ? "individual"
              : "department",
          );

          // Map API metrics to UI format
          if (
            programDetails.targets.metrics &&
            programDetails.targets.metrics.length > 0
          ) {
            const loadedMetrics: Metric[] = programDetails.targets.metrics.map(
              (apiMetric: any) => {
                const metricId = apiMetric.metricType.toLowerCase();

                // Find if it's a default metric
                const defaultMetric = DEFAULT_METRICS.find(
                  (dm) => dm.id === metricId,
                );

                // If it's a custom metric, add to availableCustomMetrics
                if (!defaultMetric) {
                  const customMetric = {
                    id: metricId,
                    name: apiMetric.metricType
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (l: string) => l.toUpperCase()),
                    unit: apiMetric.unit,
                  };
                  setAvailableCustomMetrics((prev) => {
                    const exists = prev.find((m) => m.id === metricId);
                    return exists ? prev : [...prev, customMetric];
                  });
                }

                return {
                  id: metricId,
                  name:
                    defaultMetric?.name ||
                    apiMetric.metricType
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (l: string) => l.toUpperCase()),
                  unit: defaultMetric?.unit || apiMetric.unit,
                  totalTarget: apiMetric.totalValue,
                  userPoints: apiMetric.userPoints || "",
                  managerPoints: apiMetric.managerPoints || "",
                  partialAchievementAllowed: apiMetric.partialAllowed,
                  rewardManagers: apiMetric.milestones.some(
                    (m: any) => m.rewardManager,
                  ),
                  rewardManagersOnMilestones: apiMetric.milestones.some(
                    (m: any) => m.rewardManager,
                  ), // Initialize the new property
                  milestones: apiMetric.milestones
                    .sort((a: any, b: any) => a.order - b.order)
                    .map((milestone: any, index: number) => ({
                      id: `${Date.now()}_${index}`,
                      percentageOfTarget: milestone.percentage,
                      userPoints: milestone.userPoints,
                      managerPoints: milestone.managerPoints || "",
                    })),
                };
              },
            );

            setSelectedMetrics(loadedMetrics);
          }
        }
      } catch (err: any) {
        console.error("Failed to load program data:", err);
        setError(err.message || "Failed to load program data");
      } finally {
        setIsLoading(false);
      }
    };

    loadProgramData();
  }, [programId]);

  const handleMetricToggle = (defaultMetric: (typeof DEFAULT_METRICS)[0]) => {
    const exists = selectedMetrics.find((m) => m.id === defaultMetric.id);
    if (exists) {
      setSelectedMetrics(
        selectedMetrics.filter((m) => m.id !== defaultMetric.id),
      );
    } else {
      setSelectedMetrics([
        ...selectedMetrics,
        {
          ...defaultMetric,
          totalTarget: "",
          userPoints: "",
          managerPoints: "",
          partialAchievementAllowed: false,
          milestones: [
            {
              id: "1",
              percentageOfTarget: "",
              userPoints: "",
              managerPoints: "",
            },
          ],
          rewardManagers: false,
          rewardManagersOnMilestones: false, // Initialize the new property
        },
      ]);
    }
  };

  const handleAddCustomMetric = () => {
    if (customMetricName && customMetricUnit) {
      const customMetricBase = {
        id: `custom_${Date.now()}`,
        name: customMetricName,
        unit: customMetricUnit,
      };

      const customMetric: Metric = {
        ...customMetricBase,
        totalTarget: "",
        userPoints: "",
        managerPoints: "",
        partialAchievementAllowed: false,
        milestones: [
          {
            id: "1",
            percentageOfTarget: "",
            userPoints: "",
            managerPoints: "",
          },
        ],
        rewardManagers: false,
        rewardManagersOnMilestones: false, // Initialize the new property
      };

      setAvailableCustomMetrics([...availableCustomMetrics, customMetricBase]);
      setSelectedMetrics([...selectedMetrics, customMetric]);
      setCustomMetricName("");
      setCustomMetricUnit("");
      setShowCustomMetric(false);
    }
  };

  const updateMetric = (metricId: string, updates: Partial<Metric>) => {
    setSelectedMetrics(
      selectedMetrics.map((m) =>
        m.id === metricId ? { ...m, ...updates } : m,
      ),
    );
  };

  const addMilestone = (metricId: string) => {
    setSelectedMetrics(
      selectedMetrics.map((m) => {
        if (m.id === metricId) {
          const newMilestone: Milestone = {
            id: `${Date.now()}`,
            percentageOfTarget: "",
            userPoints: "",
            managerPoints: "",
          };
          return { ...m, milestones: [...m.milestones, newMilestone] };
        }
        return m;
      }),
    );
  };

  const updateMilestone = (
    metricId: string,
    milestoneId: string,
    updates: Partial<Milestone>,
  ) => {
    setSelectedMetrics(
      selectedMetrics.map((m) => {
        if (m.id === metricId) {
          return {
            ...m,
            milestones: m.milestones.map((ms) =>
              ms.id === milestoneId ? { ...ms, ...updates } : ms,
            ),
          };
        }
        return m;
      }),
    );
  };

  const removeMilestone = (metricId: string, milestoneId: string) => {
    setSelectedMetrics(
      selectedMetrics.map((m) => {
        if (m.id === metricId) {
          return {
            ...m,
            milestones: m.milestones.filter((ms) => ms.id !== milestoneId),
          };
        }
        return m;
      }),
    );
  };

  const handleNext = async () => {
    if (!programId) {
      setError("Program ID is missing");
      return;
    }

    if (selectedMetrics.length === 0) {
      setError("Please select at least one metric");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Transform UI data to API format
      const payload = {
        targetScope: targetType === "individual" ? "INDIVIDUAL" : "DEPARTMENT",
        metrics: selectedMetrics.map((metric, index) => ({
          metricType: metric.id.toUpperCase(),
          unit: metric.unit.toUpperCase(),
          totalValue: Number(metric.totalTarget) || 0,
          userPoints: Number(metric.userPoints) || 0,
          managerPoints: metric.rewardManagers
            ? Number(metric.managerPoints) || 0
            : 0,
          partialAllowed: metric.partialAchievementAllowed,
          order: index + 1,
          milestones: metric.milestones.map((milestone, msIndex) => ({
            id: parseInt(milestone.id) || msIndex + 1,
            percentage: Number(milestone.percentageOfTarget) || 0,
            userPoints: Number(milestone.userPoints) || 0,
            managerPoints: Number(milestone.managerPoints) || 0,
            rewardManager: metric.rewardManagersOnMilestones, // Use the separate property
            order: msIndex + 1,
            absoluteValue: Math.round(
              ((Number(milestone.percentageOfTarget) || 0) / 100) *
                (Number(metric.totalTarget) || 0),
            ),
            achieved: false,
          })),
        })),
      };

      await updateProgramTargets(Number(programId), payload);

      await updateProgramAllocationRule(Number(programId), {
        allocationType: "AUTO_ALLOCATE",
      });

      onNext();
    } catch (err: any) {
      setError(err.message || "Failed to save target settings");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNumberInputChange = (value: string) => {
    // Allow empty string or valid numbers (including decimals)
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      return value;
    }
    return null;
  };

  const allAvailableMetrics = [...DEFAULT_METRICS, ...availableCustomMetrics];

  if (isLoading) {
    return (
      <div className="rounded-lg bg-white p-6 shadow">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Loading program data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Target Settings
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Define metrics, targets, and milestone rewards
          </p>
        </div>

        {/* Target Type */}
        <div>
          <label className="mb-3 block text-sm font-medium text-gray-700">
            Target Type <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setTargetType("individual")}
              className={`rounded-lg border-2 p-4 text-left transition-colors ${
                targetType === "individual"
                  ? "border-blue-600 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="font-medium text-gray-900">Individual</div>
              <div className="mt-1 text-sm text-gray-500">
                Targets defined per participant
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTargetType("department")}
              className={`rounded-lg border-2 p-4 text-left transition-colors ${
                targetType === "department"
                  ? "border-blue-600 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <div className="font-medium text-gray-900">Department</div>
              <div className="mt-1 text-sm text-gray-500">
                Single target shared by all; progress is aggregate
              </div>
            </button>
          </div>
        </div>

        {/* Select Metrics */}
        <div>
          <label className="mb-3 block text-sm font-medium text-gray-700">
            Select Metrics <span className="text-red-500">*</span>
          </label>

          <div className="mb-3 flex gap-3 overflow-x-auto pb-2">
            {allAvailableMetrics.map((metric) => {
              const isSelected = selectedMetrics.some(
                (m) => m.id === metric.id,
              );
              return (
                <button
                  key={metric.id}
                  type="button"
                  onClick={() => handleMetricToggle(metric)}
                  className={`flex min-w-fit flex-shrink-0 items-center justify-between rounded-lg border-2 px-4 py-3 transition-all ${
                    isSelected
                      ? "border-blue-600 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  <span
                    className={`whitespace-nowrap text-sm font-medium ${isSelected ? "text-blue-900" : "text-gray-700"}`}
                  >
                    {metric.name} ({metric.unit})
                  </span>
                  {isSelected && (
                    <svg
                      className="ml-2 h-5 w-5 text-blue-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              );
            })}
          </div>

          {!showCustomMetric ? (
            <button
              type="button"
              onClick={() => setShowCustomMetric(true)}
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              + Add Custom Metric
            </button>
          ) : (
            <div className="space-y-3 rounded-lg border p-4">
              <input
                type="text"
                placeholder="Metric Name"
                value={customMetricName}
                onChange={(e) => setCustomMetricName(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                placeholder="Unit (e.g., ₹, units, leads)"
                value={customMetricUnit}
                onChange={(e) => setCustomMetricUnit(e.target.value)}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={handleAddCustomMetric}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomMetric(false);
                    setCustomMetricName("");
                    setCustomMetricUnit("");
                  }}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Metric Configuration Cards */}
        {selectedMetrics.length > 0 && (
          <div className="space-y-6">
            {selectedMetrics.map((metric) => (
              <div
                key={metric.id}
                className="overflow-hidden rounded-xl border-2 border-gray-200 bg-white shadow-sm"
              >
                {/* Metric Header */}
                <div className="border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        {metric.name}
                      </h3>
                      <p className="mt-0.5 text-sm text-gray-600">
                        Unit: {metric.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5">
                      <svg
                        className="h-5 w-5 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                      <span className="text-sm font-medium text-gray-700">
                        Metric Config
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 p-6">
                  {/* Basic Target Configuration */}
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-900">
                        Total Target Value{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={metric.totalTarget}
                        onChange={(e) => {
                          const sanitized = handleNumberInputChange(
                            e.target.value,
                          );
                          if (sanitized !== null) {
                            updateMetric(metric.id, {
                              totalTarget:
                                sanitized === "" ? "" : Number(sanitized),
                            });
                          }
                        }}
                        placeholder="Enter target value"
                        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 p-3">
                      <span className="text-sm font-medium text-gray-700">
                        Partial Achievement Allowed
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateMetric(metric.id, {
                            partialAchievementAllowed:
                              !metric.partialAchievementAllowed,
                          })
                        }
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                          metric.partialAchievementAllowed
                            ? "bg-blue-600"
                            : "bg-gray-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            metric.partialAchievementAllowed
                              ? "translate-x-6"
                              : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Target Achievement Rewards Section */}
                  <div className="rounded-lg border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-sky-50 p-5">
                    <div className="mb-4 flex items-center gap-2">
                      <svg
                        className="h-5 w-5 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                        />
                      </svg>
                      <h4 className="text-base font-bold text-gray-900">
                        Full Target Achievement Rewards
                      </h4>
                    </div>
                    <p className="mb-4 text-xs text-gray-600">
                      Points awarded when 100% of the target is achieved
                    </p>

                    <div className="mb-4 flex items-center justify-between rounded-lg border border-blue-200 bg-white p-3">
                      <span className="text-sm font-medium text-gray-700">
                        Reward Managers
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateMetric(metric.id, {
                            rewardManagers: !metric.rewardManagers,
                          })
                        }
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                          metric.rewardManagers ? "bg-blue-600" : "bg-gray-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            metric.rewardManagers
                              ? "translate-x-6"
                              : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-lg border border-blue-200 bg-white p-3">
                        <label className="mb-2 block text-xs font-semibold text-gray-700">
                          User Points <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={metric.userPoints}
                          onChange={(e) => {
                            const sanitized = handleNumberInputChange(
                              e.target.value,
                            );
                            if (sanitized !== null) {
                              updateMetric(metric.id, {
                                userPoints:
                                  sanitized === "" ? "" : Number(sanitized),
                              });
                            }
                          }}
                          placeholder="Enter points"
                          className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      {metric.rewardManagers && (
                        <div className="rounded-lg border border-blue-200 bg-white p-3">
                          <label className="mb-2 block text-xs font-semibold text-gray-700">
                            Manager Points{" "}
                            <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={metric.managerPoints}
                            onChange={(e) => {
                              const sanitized = handleNumberInputChange(
                                e.target.value,
                              );
                              if (sanitized !== null) {
                                updateMetric(metric.id, {
                                  managerPoints:
                                    sanitized === "" ? "" : Number(sanitized),
                                });
                              }
                            }}
                            placeholder="Enter points"
                            className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Milestone Rewards Section */}
                  {metric.partialAchievementAllowed && (
                    <div className="rounded-lg border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-pink-50 p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <svg
                            className="h-5 w-5 text-blue-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                            />
                          </svg>
                          <h4 className="text-base font-bold text-gray-900">
                            Milestone Rewards
                          </h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => addMilestone(metric.id)}
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
                        >
                          + Add Milestone
                        </button>
                      </div>
                      <p className="mb-4 text-xs text-gray-600">
                        Points awarded at specific percentages of target
                        completion
                      </p>

                      <div className="mb-4 flex items-center justify-between rounded-lg border border-blue-200 bg-white p-3">
                        <span className="text-sm font-medium text-gray-700">
                          Reward Managers on Milestones
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateMetric(metric.id, {
                              rewardManagersOnMilestones:
                                !metric.rewardManagersOnMilestones,
                            })
                          }
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                            metric.rewardManagersOnMilestones
                              ? "bg-blue-600"
                              : "bg-gray-200"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              metric.rewardManagersOnMilestones
                                ? "translate-x-6"
                                : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>

                      <div className="space-y-3">
                        {metric.milestones.map((milestone, index) => (
                          <div
                            key={milestone.id}
                            className="flex items-center space-x-3 rounded-lg border border-blue-200 bg-white p-3"
                          >
                            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                              {index + 1}
                            </div>
                            <div
                              className={`grid flex-1 gap-3 ${metric.rewardManagersOnMilestones ? "grid-cols-3" : "grid-cols-2"}`}
                            >
                              <div>
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                  % of Target
                                </label>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={milestone.percentageOfTarget}
                                  onChange={(e) => {
                                    const sanitized = handleNumberInputChange(
                                      e.target.value,
                                    );
                                    if (sanitized !== null) {
                                      updateMilestone(metric.id, milestone.id, {
                                        percentageOfTarget:
                                          sanitized === ""
                                            ? ""
                                            : Number(sanitized),
                                      });
                                    }
                                  }}
                                  placeholder="e.g., 25"
                                  className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-xs font-medium text-gray-600">
                                  User Points
                                </label>
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={milestone.userPoints}
                                  onChange={(e) => {
                                    const sanitized = handleNumberInputChange(
                                      e.target.value,
                                    );
                                    if (sanitized !== null) {
                                      updateMilestone(metric.id, milestone.id, {
                                        userPoints:
                                          sanitized === ""
                                            ? ""
                                            : Number(sanitized),
                                      });
                                    }
                                  }}
                                  placeholder="Enter points"
                                  className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              {metric.rewardManagersOnMilestones && (
                                <div>
                                  <label className="mb-1 block text-xs font-medium text-gray-600">
                                    Manager Points
                                  </label>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={milestone.managerPoints}
                                    onChange={(e) => {
                                      const sanitized = handleNumberInputChange(
                                        e.target.value,
                                      );
                                      if (sanitized !== null) {
                                        updateMilestone(metric.id, milestone.id, {
                                          managerPoints:
                                            sanitized === ""
                                              ? ""
                                              : Number(sanitized),
                                        });
                                      }
                                    }}
                                    placeholder="Enter points"
                                    className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                </div>
                              )}
                            </div>
                            {metric.milestones.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeMilestone(metric.id, milestone.id)
                                }
                                className="rounded-lg p-1.5 text-red-600 transition-colors hover:bg-red-50"
                              >
                                <svg
                                  className="h-5 w-5"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {metric.milestones.length === 0 && (
                        <div className="rounded-lg border-2 border-dashed border-blue-200 bg-white py-8 text-center text-sm text-gray-500">
                          No milestones added yet. Click "Add Milestone" to create
                          milestone rewards.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="mt-8 flex justify-between">
        <button
          onClick={onBack}
          disabled={isSubmitting}
          className="rounded-md border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={selectedMetrics.length === 0 || isSubmitting}
          className="rounded-md bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {isSubmitting ? "Saving..." : "Next"}
        </button>
      </div>
    </div>
  );
}
