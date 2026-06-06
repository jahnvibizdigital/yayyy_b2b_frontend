'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getProgramDetails, publishProgram, ProgramDetails } from '@/lib/programsApi';

interface ReviewPublishStepProps {
  onBack: () => void;
  programId: string | null;
}

export default function ReviewPublishStep({ onBack, programId }: ReviewPublishStepProps) {
  const router = useRouter();
  const [programDetails, setProgramDetails] = useState<ProgramDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (programId) {
      loadProgramDetails();
    }
  }, [programId]);

  const loadProgramDetails = async () => {
    if (!programId) return;

    try {
      setLoading(true);
      setError(null);
      const details = await getProgramDetails(parseInt(programId));
      setProgramDetails(details);
    } catch (err) {
      setError('Failed to load program details');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!programId) return;

    try {
      setPublishing(true);
      await publishProgram(parseInt(programId));
      localStorage.removeItem('draftProgramId');
      localStorage.removeItem('draftProgramStatus');
      router.push('/programs/admin/viewPrograms');
    } catch (err) {
      setError('Failed to publish program');
      console.error(err);
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white shadow-sm rounded-lg p-6 border border-gray-200">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-10 w-10 border-2 border-blue-600 border-t-transparent"></div>
          <p className="mt-4 text-gray-600">Loading program details...</p>
        </div>
      </div>
    );
  }

  if (error || !programDetails) {
    return (
      <div className="bg-white shadow-sm rounded-lg p-6 border border-gray-200">
        <div className="text-center py-12">
          <p className="text-red-600 mb-4">{error || 'Failed to load program details'}</p>
          <button
            onClick={loadProgramDetails}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      {/* Header Section */}
      <div className="border-b border-gray-200 px-8 py-6 bg-gray-50">
        <h2 className="text-2xl font-semibold text-gray-900">Review & Publish</h2>
        <p className="text-sm text-gray-600 mt-1">Review all details before publishing your program</p>
      </div>

      <div className="p-8 space-y-8">
        {/* Basic Details */}
        <div>
          <div className="mb-4 pb-3 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Basic Details</h3>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Name</p>
              <p className="text-base text-gray-900">{programDetails.name}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Type</p>
              <p className="text-base text-gray-900">{programDetails.programType}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Department</p>
              <p className="text-base text-gray-900">{programDetails.departmentNames}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Duration</p>
              <p className="text-base text-gray-900">
                {new Date(programDetails.startDate).toLocaleDateString()} to {new Date(programDetails.endDate).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        {/* Budget Details */}
        {programDetails.budget && (
          <div>
            <div className="mb-4 pb-3 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Budget & Team</h3>
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-blue-50 rounded-md p-4 border border-blue-100">
                  <p className="text-xs font-medium text-blue-700 uppercase tracking-wide mb-1">Program Budget</p>
                  <p className="text-xl font-semibold text-blue-900">{programDetails.budget.programBudget.toLocaleString()} pts</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Budget Visibility</p>
                  <p className="text-base text-gray-900">
                    {programDetails.budget.showBudgetToManagers ? 'Visible to Managers' : 'Hidden from Managers'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Managers Assigned</p>
                  <p className="text-xl font-semibold text-gray-900">{programDetails.budget.managerIds.length}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Total Participants</p>
                  <p className="text-xl font-semibold text-gray-900">{programDetails.budget.participantIds.length}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Targets & Metrics */}
        {programDetails.targets && (
          <div>
            <div className="mb-4 pb-3 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Targets & Metrics</h3>
            </div>
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Target Scope</p>
                <p className="text-base text-gray-900">{programDetails.targets.targetScope || 'Not set'}</p>
              </div>

              {programDetails.targets.metrics.map((metric, idx) => (
                <div key={idx} className="bg-gray-50 rounded-md p-6 border border-gray-200">
                  <p className="font-semibold text-gray-900 text-base mb-4">{metric.metricType.replace('_', ' ')}</p>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide block mb-1">Unit</span>
                      <span className="text-sm text-gray-900">{metric.unit}</span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide block mb-1">Total Value</span>
                      <span className="text-sm text-gray-900">{metric.totalValue}</span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide block mb-1">Partial Allowed</span>
                      <span className="text-sm text-gray-900">{metric.partialAllowed ? 'Yes' : 'No'}</span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-gray-500 uppercase tracking-wide block mb-1">Milestones</span>
                      <span className="text-sm text-gray-900">{metric.milestones.length}</span>
                    </div>
                  </div>
                  {metric.milestones.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-300">
                      <p className="text-xs font-medium text-gray-700 uppercase tracking-wide mb-3">Milestone Details</p>
                      <div className="space-y-2">
                        {metric.milestones.map((milestone: any, mIdx: any) => (
                          <div key={mIdx} className="bg-white rounded p-3 border-l-3 border-blue-600 text-sm text-gray-700">
                            <span className="font-medium text-gray-900">Milestone {mIdx + 1}:</span> {milestone.percentage}% - 
                            User: {milestone.userPoints} pts, Manager: {milestone.managerPoints} pts
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notifications */}
        {programDetails.notifications && programDetails.notifications.length > 0 && (
          <div>
            <div className="mb-4 pb-3 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
            </div>
            <div className="space-y-3">
              {programDetails.notifications.map((notification) => (
                <div key={notification.id} className="flex items-center justify-between bg-gray-50 p-4 rounded-md border border-gray-200">
                  <div>
                    <p className="font-medium text-sm text-gray-900">{notification.event.replace(/_/g, ' ')}</p>
                    {notification.daysBefore && (
                      <p className="text-xs text-gray-500 mt-1">{notification.daysBefore} days before</p>
                    )}
                  </div>
                  <span className={`text-xs font-medium px-3 py-1 rounded ${notification.enabled ? 'text-green-700 bg-green-50 border border-green-200' : 'text-gray-500 bg-gray-100 border border-gray-200'}`}>
                    {notification.enabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="bg-gray-50 px-8 py-5 flex justify-between items-center border-t border-gray-200">
        <button
          onClick={onBack}
          disabled={publishing}
          className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-100 disabled:opacity-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handlePublish}
          disabled={publishing}
          className="px-6 py-2 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {publishing ? 'Publishing...' : 'Publish Program'}
        </button>
      </div>
    </div>
  );
}
