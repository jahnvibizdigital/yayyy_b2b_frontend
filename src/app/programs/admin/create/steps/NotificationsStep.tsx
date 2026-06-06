'use client';

import { useState, useEffect } from 'react';
import { updateProgramNotifications, getProgramDetails } from '@/lib/programsApi';

interface NotificationsStepProps {
  onNext: () => void;
  onBack: () => void;
  programId: string | null;
}

export default function NotificationsStep({ onNext, onBack, programId }: NotificationsStepProps) {
  const [notifications, setNotifications] = useState({
    programStart: true,
    milestoneReached: true,
    nearTarget: true,
    pointsAllocated: true,
    programEndReminder: true,
  });

  const [reminderDays, setReminderDays] = useState(7);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingData, setIsFetchingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load program data if editing draft
  useEffect(() => {
    const loadProgramData = async () => {
      if (!programId) return;

      setIsFetchingData(true);
      try {
        const programDetails = await getProgramDetails(parseInt(programId));
        
        if (programDetails.notifications && programDetails.notifications.length > 0) {
          const notificationMap: any = {
            programStart: true,
            milestoneReached: true,
            nearTarget: true,
            pointsAllocated: true,
            programEndReminder: true,
          };

          programDetails.notifications.forEach((notification: any) => {
            switch (notification.event) {
              case 'PROGRAM_START':
                notificationMap.programStart = notification.enabled;
                break;
              case 'MILESTONE_REACHED':
                notificationMap.milestoneReached = notification.enabled;
                break;
              case 'NEAR_TARGET':
                notificationMap.nearTarget = notification.enabled;
                break;
              case 'POINTS_ALLOCATED':
                notificationMap.pointsAllocated = notification.enabled;
                break;
              case 'PROGRAM_END_REMINDER':
                notificationMap.programEndReminder = notification.enabled;
                if (notification.daysBefore) {
                  setReminderDays(notification.daysBefore);
                }
                break;
            }
          });

          setNotifications(notificationMap);
        }
      } catch (err: any) {
        console.error('Failed to load program data:', err);
        setError(err.message || 'Failed to load program data');
      } finally {
        setIsFetchingData(false);
      }
    };

    loadProgramData();
  }, [programId]);

  const handleToggle = (key: keyof typeof notifications) => {
    setNotifications(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleNext = async () => {
    if (!programId) {
      setError('Program ID is missing');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await updateProgramNotifications(parseInt(programId), {
        settings: {
          PROGRAM_START: {
            enabled: notifications.programStart,
          },
          MILESTONE_REACHED: {
            enabled: notifications.milestoneReached,
          },
          NEAR_TARGET: {
            enabled: notifications.nearTarget,
          },
          POINTS_ALLOCATED: {
            enabled: notifications.pointsAllocated,
          },
          PROGRAM_END_REMINDER: {
            enabled: notifications.programEndReminder,
            daysBefore: notifications.programEndReminder ? reminderDays : undefined,
          },
        },
      });

      onNext();
    } catch (err: any) {
      setError(err.message || 'Failed to save notification settings');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white shadow rounded-lg p-6">
      {isFetchingData ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
            <p className="mt-4 text-sm text-gray-600">Loading notification settings...</p>
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-1">Notification Settings</h2>
              <p className="text-sm text-gray-600">Configure when notifications are sent to participants</p>
            </div>
            
            <div className="space-y-4">
              {/* Program Start */}
              <div className="flex items-center justify-between py-3 border-b border-gray-200">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Program Start</h3>
                  <p className="text-sm text-gray-500">Notify when program begins</p>
                </div>
                <button
                  onClick={() => handleToggle('programStart')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.programStart ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.programStart ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Milestone Reached */}
              <div className="flex items-center justify-between py-3 border-b border-gray-200">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Milestone Reached</h3>
                  <p className="text-sm text-gray-500">Notify when a milestone is achieved</p>
                </div>
                <button
                  onClick={() => handleToggle('milestoneReached')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.milestoneReached ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.milestoneReached ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Near Target (80%) */}
              <div className="flex items-center justify-between py-3 border-b border-gray-200">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Near Target (80%)</h3>
                  <p className="text-sm text-gray-500">Notify when approaching target completion</p>
                </div>
                <button
                  onClick={() => handleToggle('nearTarget')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.nearTarget ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.nearTarget ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Points Allocated */}
              <div className="flex items-center justify-between py-3 border-b border-gray-200">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Points Allocated</h3>
                  <p className="text-sm text-gray-500">Notify when rewards are credited</p>
                </div>
                <button
                  onClick={() => handleToggle('pointsAllocated')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.pointsAllocated ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.pointsAllocated ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Program End Reminder */}
              <div className="flex items-center justify-between py-3 border-b border-gray-200">
                <div>
                  <h3 className="text-sm font-medium text-gray-900">Program End Reminder</h3>
                  <p className="text-sm text-gray-500">Remind before program ends</p>
                </div>
                <button
                  onClick={() => handleToggle('programEndReminder')}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    notifications.programEndReminder ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      notifications.programEndReminder ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Reminder Days Input */}
              {notifications.programEndReminder && (
                <div className="pl-4 py-3 flex items-center gap-3">
                  <label htmlFor="reminderDays" className="text-sm font-medium text-gray-700">
                    Remind days before end:
                  </label>
                  <input
                    type="number"
                    id="reminderDays"
                    min="1"
                    max="365"
                    value={reminderDays}
                    onChange={(e) => setReminderDays(parseInt(e.target.value) || 1)}
                    className="w-20 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">Error</h3>
                    <div className="mt-2 text-sm text-red-700">
                      <p>{error}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 flex justify-between">
            <button
              onClick={onBack}
              disabled={isLoading}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>
            <button
              onClick={handleNext}
              disabled={isLoading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Saving...' : 'Next'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
