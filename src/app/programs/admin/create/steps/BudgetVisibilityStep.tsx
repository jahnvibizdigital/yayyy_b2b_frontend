"use client";

import { useState, useEffect } from 'react';
import { fetchFinanceOverview } from '@/lib/api';
import { fetchAllUsers, fetchManagers } from '@/lib/usersApi';
import { updateProgramBudget, getProgramDetails } from '@/lib/programsApi';
import { fetchDepartments } from '@/lib/departmentsApi';
import { Wallet, Users, Eye, EyeOff, UserCheck, CheckCircle2, Circle } from 'lucide-react';

interface BudgetVisibilityStepProps {
  onNext: () => void;
  onBack: () => void;
  programId: string | null;
}

interface Manager {
  id: string;
  name: string;
  email: string;
}

interface Participant {
  id: string;
  name: string;
  role: string;
  email: string;
  department: string;
}

export default function BudgetVisibilityStep({
  onNext,
  onBack,
  programId,
}: BudgetVisibilityStepProps) {
  const [budget, setBudget] = useState("");
  const [showBudgetToManagers, setShowBudgetToManagers] = useState(false);
  const [selectedManagers, setSelectedManagers] = useState<string[]>([]);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    [],
  );
  const [masterWalletBalance, setMasterWalletBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [addBudgetNow, setAddBudgetNow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(new Set());

  // Track initial values to detect changes
  const [initialState, setInitialState] = useState({
    budget: "",
    showBudgetToManagers: false,
    selectedManagers: [] as string[],
    selectedParticipants: [] as string[],
    addBudgetNow: false,
  });

  const handleManagerToggle = (managerId: string) => {
    setSelectedManagers((prev) =>
      prev.includes(managerId)
        ? prev.filter((id) => id !== managerId)
        : [...prev, managerId],
    );
  };

  const handleParticipantToggle = (participantId: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(participantId)
        ? prev.filter((id) => id !== participantId)
        : [...prev, participantId],
    );
  };

  const handleSelectAllParticipants = () => {
    if (selectedParticipants.length === participants.length) {
      setSelectedParticipants([]);
    } else {
      setSelectedParticipants(participants.map((p) => p.id));
    }
  };

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    // Only allow empty string or positive integers (no decimals, no negative)
    if (value === "" || /^\d+$/.test(value)) {
      const numValue = parseInt(value);

      // Validate against master wallet balance
      if (value === "" || (numValue >= 0 && numValue <= masterWalletBalance)) {
        setBudget(value);
      }
    }
  };

  const hasChanges = () => {
    const currentBudget = addBudgetNow ? budget : "0";
    const initialBudget = initialState.addBudgetNow ? initialState.budget : "0";

    return (
      currentBudget !== initialBudget ||
      showBudgetToManagers !== initialState.showBudgetToManagers ||
      JSON.stringify(selectedManagers.sort()) !==
        JSON.stringify(initialState.selectedManagers.sort()) ||
      JSON.stringify(selectedParticipants.sort()) !==
        JSON.stringify(initialState.selectedParticipants.sort())
    );
  };

  const handleNext = async () => {
    if (selectedManagers.length === 0) {
      alert("Please assign at least one manager");
      return;
    }
    if (addBudgetNow && (!budget || parseInt(budget) <= 0)) {
      alert("Please enter a valid budget");
      return;
    }

    if (!programId) {
      alert("Program ID is missing");
      return;
    }

    // Check if there are any changes
    if (!hasChanges()) {
      onNext();
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        programBudget: addBudgetNow ? parseInt(budget) : 0,
        showBudgetToManagers,
        managerIds: selectedManagers.map((id) => parseInt(id)),
        participantIds: selectedParticipants.map((id) => parseInt(id)),
      };

      await updateProgramBudget(parseInt(programId), payload);

      // Update initial state after successful save
      setInitialState({
        budget: addBudgetNow ? budget : "",
        showBudgetToManagers,
        selectedManagers: [...selectedManagers],
        selectedParticipants: [...selectedParticipants],
        addBudgetNow,
      });

      onNext();
    } catch (error: any) {
      console.error("Failed to update program budget:", error);
      alert(
        error.message || "Failed to update program budget. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

      try {
        // Load finance data
        const financeData = await fetchFinanceOverview();
        setMasterWalletBalance(financeData.clientWalletBalance || 0);

        // Load managers and participants in parallel
        const token = localStorage.getItem("accessToken") || "";
        const [managerUsers, clientAdminResponse, departmentsResponse] =
          await Promise.all([
            fetchManagers(token, 0, 100),
            fetchAllUsers(),
            fetchDepartments(token),
          ]);

        // Format managers - keep ID as string for consistency
        const formattedManagers = managerUsers.map((user: any) => ({
          id: String(user.id),
          name:
            user.name ||
            `${user.firstName || ""} ${user.lastName || ""}`.trim(),
          email: user.email,
        }));
        setManagers(formattedManagers);

        // Get all users initially
        // @ts-ignore
        let allUsers = clientAdminResponse.content;

        // Load program data if editing draft
        if (programId) {
          const programDetails = await getProgramDetails(parseInt(programId));

          // Filter users based on selected departments
          if (
            programDetails.departmentIds &&
            programDetails.departmentIds.length > 0
          ) {
            // Get department names from department IDs
            const selectedDepartmentNames = departmentsResponse.content
              .filter((dept: any) =>
                programDetails.departmentIds.includes(dept.id),
              )
              .map((dept: any) => dept.name);

            // Filter users whose department matches any of the selected departments
            allUsers = allUsers.filter(
              (user: any) =>
                user.department &&
                selectedDepartmentNames.includes(user.department),
            );
          }

          // Load budget configuration if exists
          if (programDetails.budget) {
            const budgetValue = programDetails.budget.programBudget || 0;
            const budgetStr = budgetValue > 0 ? budgetValue.toString() : "";
            const shouldAddBudget = budgetValue > 0;

            setBudget(budgetStr);
            setAddBudgetNow(shouldAddBudget);
            setShowBudgetToManagers(
              programDetails.budget.showBudgetToManagers || false,
            );

            // Auto-select assigned managers - convert API IDs to strings
            if (
              programDetails.budget.managerIds &&
              programDetails.budget.managerIds.length > 0
            ) {
              const managerIdsToSelect = programDetails.budget.managerIds
                .map((id: number) => String(id))
                .filter((id: string) =>
                  formattedManagers.some((m: Manager) => m.id === id),
                );

              setSelectedManagers(managerIdsToSelect);
            }

            // Auto-select assigned participants - convert API IDs to strings
            if (
              programDetails.budget.participantIds &&
              programDetails.budget.participantIds.length > 0
            ) {
              const participantIdsToSelect =
                programDetails.budget.participantIds
                  .map((id: number) => String(id))
                  .filter((id: string) =>
                    allUsers.some((p: any) => String(p.id) === id),
                  );

              setSelectedParticipants(participantIdsToSelect);
            }

            // Set initial state for change detection
            setInitialState({
              budget: budgetStr,
              showBudgetToManagers:
                programDetails.budget.showBudgetToManagers || false,
              selectedManagers: programDetails.budget.managerIds
                ? programDetails.budget.managerIds.map((id: number) =>
                    String(id),
                  )
                : [],
              selectedParticipants: programDetails.budget.participantIds
                ? programDetails.budget.participantIds.map((id: number) =>
                    String(id),
                  )
                : [],
              addBudgetNow: shouldAddBudget,
            });
          }
        }

        // Format filtered participants with email and department
        const members = allUsers.map((user: any) => ({
          id: String(user.id),
          name: `${user.firstName}${user.lastName ? " " + user.lastName : ""}`,
          role: user.role || 'Team Member',
          email: user.email || '',
          department: user.department || 'Unassigned'
        }));
        setParticipants(members);
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [programId]);

  const toggleDepartment = (department: string) => {
    setExpandedDepartments(prev => {
      const newSet = new Set(prev);
      if (newSet.has(department)) {
        newSet.delete(department);
      } else {
        newSet.add(department);
      }
      return newSet;
    });
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <div className="space-y-6">
        {/* Header */}
        <div className="border-b pb-4">
          <div className="mb-2 flex items-center space-x-3">
            <h2 className="text-xl font-semibold text-gray-900">
              Budget & Visibility
            </h2>
          </div>
          <p className="text-sm text-gray-600">
            Configure budget allocation and team assignments
          </p>
        </div>

        {/* Wallet Balances */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-gray-200 p-4 transition-shadow hover:shadow-md">
            <div className="mb-3 flex items-center space-x-2">
              <Wallet className="h-5 w-5 text-gray-600" />
              <div className="text-sm font-medium text-gray-600">
                Master Wallet Balance
              </div>
            </div>
            <div className="text-2xl font-semibold text-gray-900">
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="h-5 w-5 animate-spin rounded-full border-b-2 border-gray-900"></div>
                  <span className="text-base">Loading...</span>
                </div>
              ) : (
                `${masterWalletBalance.toLocaleString()} pts`
              )}
            </div>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gradient-to-br from-blue-50 to-white p-4 transition-shadow hover:shadow-md">
            <div className="mb-3 flex items-center space-x-2">
              <Wallet className="h-5 w-5 text-blue-600" />
              <div className="text-sm font-medium text-gray-600">
                Program Wallet
              </div>
            </div>
            <div className="text-2xl font-semibold text-blue-600">
              {budget && parseInt(budget) > 0
                ? parseInt(budget).toLocaleString()
                : "0"}{" "}
              pts
            </div>
          </div>
        </div>

        {/* Add Budget Now Toggle */}
        <div className="flex items-start space-x-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <input
            type="checkbox"
            id="addBudgetNow"
            checked={addBudgetNow}
            onChange={(e) => setAddBudgetNow(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <div className="flex-1">
            <label
              htmlFor="addBudgetNow"
              className="flex cursor-pointer items-center space-x-2 font-medium text-gray-900"
            >
              <Wallet className="h-4 w-4" />
              <span>Add budget now</span>
            </label>
            <p className="mt-1 text-sm text-gray-600">
              Set program budget immediately or configure it later
            </p>
          </div>
        </div>

        {/* Budget Input or Message */}
        {addBudgetNow ? (
          <div>
            <label className="mb-2 block flex items-center space-x-2 text-sm font-medium text-gray-700">
              <span>
                Program Budget (points) <span className="text-red-500">*</span>
              </span>
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={budget}
                onChange={handleBudgetChange}
                onWheel={(e) => e.currentTarget.blur()}
                className="w-full rounded-md border border-gray-300 px-4 py-2.5 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                placeholder="Enter budget amount"
              />
              <p className="mt-1 text-xs text-gray-500">
                Maximum: {masterWalletBalance.toLocaleString()} pts (Master
                Wallet Balance)
              </p>
            </div>
            {budget && parseInt(budget) > masterWalletBalance && (
              <p className="mt-1 text-sm text-red-600">
                Budget cannot exceed Master Wallet balance
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-800">
              <span className="font-medium">You can set the budget later.</span>{" "}
              Note: Allocations will be blocked until budget is set.
            </p>
          </div>
        )}

        {/* Show Budget Toggle */}
        <div className="flex items-start space-x-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <input
            type="checkbox"
            id="showBudget"
            checked={showBudgetToManagers}
            onChange={(e) => setShowBudgetToManagers(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <div className="flex-1">
            <label
              htmlFor="showBudget"
              className="flex cursor-pointer items-center space-x-2 font-medium text-gray-900"
            >
              {showBudgetToManagers ? (
                <Eye className="h-4 w-4" />
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
              <span>Show Budget to Managers</span>
            </label>
            <p className="mt-1 text-sm text-gray-600">
              When enabled, assigned managers can view program budget and
              remaining balance
            </p>
          </div>
        </div>

        {/* Assign Managers */}
        <div>
          <label className="mb-3 block flex items-center space-x-2 text-sm font-medium text-gray-700">
            <UserCheck className="h-4 w-4" />
            <span>
              Assign Managers <span className="text-red-500">*</span>{" "}
              <span className="font-normal text-gray-500">
                (at least one required)
              </span>
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {managers.map((manager) => (
              <div
                key={manager.id}
                onClick={() => handleManagerToggle(manager.id)}
                className={`flex cursor-pointer items-center justify-between rounded-md border p-3 transition-all ${
                  selectedManagers.includes(manager.id)
                    ? "border-blue-500 bg-blue-50 shadow-sm"
                    : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center">
                    {selectedManagers.includes(manager.id) ? (
                      <CheckCircle2 className="h-5 w-5 text-blue-600" />
                    ) : (
                      <Circle className="h-5 w-5 text-gray-300" />
                    )}
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-600 font-medium text-white">
                    {manager.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">
                      {manager.name}
                    </div>
                    <div className="text-sm text-gray-600">{manager.email}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assign Participants */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <label className="block flex items-center space-x-2 text-sm font-medium text-gray-700">
              <Users className="h-4 w-4" />
              <span>Assign Participants</span>
            </label>
            <button
              onClick={handleSelectAllParticipants}
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              {selectedParticipants.length === participants.length
                ? "Deselect All"
                : "Select All"}
            </button>
          </div>
          <div className="space-y-3">
            {Object.entries(
              participants.reduce((acc, participant) => {
                const dept = participant.department || 'Unassigned';
                if (!acc[dept]) acc[dept] = [];
                acc[dept].push(participant);
                return acc;
              }, {} as Record<string, Participant[]>)
            ).map(([department, deptParticipants]) => {
              const isExpanded = expandedDepartments.has(department);
              const allSelected = deptParticipants.every(p => selectedParticipants.includes(p.id));
              const hasParticipants = deptParticipants.length > 0;
              
              return (
                <div key={department} className="border border-gray-200 rounded-lg overflow-hidden">
                  {/* Department Header */}
                  <div 
                    className={`flex items-center justify-between p-4 bg-gray-50 transition-colors ${
                      hasParticipants ? 'hover:bg-gray-100 cursor-pointer' : 'cursor-default'
                    }`}
                    onClick={() => hasParticipants && toggleDepartment(department)}
                  >
                    <div className="flex items-center space-x-3">
                      {hasParticipants && (
                        <div className={`transform transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                          <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      )}
                      <h3 className="font-semibold text-gray-900">{department}</h3>
                      <span className={`text-sm px-2 py-0.5 rounded-full ${
                        hasParticipants 
                          ? 'text-gray-500 bg-gray-200' 
                          : 'text-gray-400 bg-gray-100'
                      }`}>
                        {deptParticipants.length} {deptParticipants.length === 1 ? 'user' : 'users'}
                      </span>
                    </div>
                    {hasParticipants && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const deptIds = deptParticipants.map(p => p.id);
                          if (allSelected) {
                            setSelectedParticipants(prev => prev.filter(id => !deptIds.includes(id)));
                          } else {
                            setSelectedParticipants(prev => [...new Set([...prev, ...deptIds])]);
                          }
                        }}
                        className="text-xs text-blue-600 hover:text-blue-700 font-medium px-3 py-1 hover:bg-blue-50 rounded transition-colors"
                      >
                        {allSelected ? 'Deselect All' : 'Select All'}
                      </button>
                    )}
                  </div>

                  {/* Department Users List */}
                  {isExpanded && hasParticipants && (
                    <div className="p-3 bg-white space-y-2">
                      {deptParticipants.map((participant) => (
                        <div
                          key={participant.id}
                          onClick={() => handleParticipantToggle(participant.id)}
                          className={`flex items-center justify-between p-3 border rounded-md cursor-pointer transition-all ${
                            selectedParticipants.includes(participant.id)
                              ? 'border-blue-500 bg-blue-50 shadow-sm'
                              : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex items-center space-x-3 flex-1 min-w-0">
                            <div className="flex items-center justify-center flex-shrink-0">
                              {selectedParticipants.includes(participant.id) ? (
                                <CheckCircle2 className="w-5 h-5 text-blue-600" />
                              ) : (
                                <Circle className="w-5 h-5 text-gray-300" />
                              )}
                            </div>
                            <div className="w-10 h-10 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center text-white font-medium text-sm flex-shrink-0">
                              {participant.name.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-gray-900 truncate">{participant.name}</div>
                              <div className="text-sm text-gray-600 truncate">{participant.email}</div>
                            </div>
                            <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full flex-shrink-0">
                              {participant.role}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-between border-t pt-6">
        <button
          onClick={onBack}
          disabled={submitting}
          className="rounded-md border border-gray-300 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={submitting}
          className="flex items-center space-x-2 rounded-md bg-blue-600 px-6 py-2 font-medium text-white shadow-sm transition-colors hover:bg-blue-700 hover:shadow disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting && (
            <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-white"></div>
          )}
          <span>{submitting ? "Saving..." : "Next"}</span>
        </button>
      </div>
    </div>
  );
}
