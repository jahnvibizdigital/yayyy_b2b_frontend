'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getProgramDetails, updateProgramPostPublish, ProgramDetails } from '@/lib/programsApi';
import { fetchManagers, fetchUsers } from '@/lib/usersApi';
import { ArrowLeft, Save, Plus, Trash2, X } from 'lucide-react';

export default function EditProgramPage() {
  const router = useRouter();
  const params = useParams();
  const programId = Number(params?.id);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [program, setProgram] = useState<ProgramDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [managers, setManagers] = useState<any[]>([]);
  const [users, setUsers] = useState<any>({ content: [] });

  // Form state
  const [programBudget, setProgramBudget] = useState(0);
  const [managerIds, setManagerIds] = useState<number[]>([]);
  const [participantIds, setParticipantIds] = useState<number[]>([]);
  const [targetScope, setTargetScope] = useState('DEPARTMENT');
  const [metrics, setMetrics] = useState<any[]>([]);  
  useEffect(() => {
    loadProgramDetails();
    loadManagersAndUsers();
  }, [programId]);

  const loadProgramDetails = async () => {
    try {
      setLoading(true);
      const data = await getProgramDetails(programId);
      setProgram(data);
      
      // Populate form with existing data
      setProgramBudget(data.budget?.programBudget || 0);
      setManagerIds(data.budget?.managerIds || []);
      setParticipantIds(data.budget?.participantIds || []);
      setTargetScope(data.targets?.targetScope || 'DEPARTMENT');
      setMetrics(data.targets?.metrics || []);
      
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load program details');
    } finally {
      setLoading(false);
    }
  };

  const loadManagersAndUsers = async () => {
    const accessToken = localStorage.getItem('accessToken') || '';

    try {
      const [managersData, usersData] = await Promise.all([
        fetchManagers(accessToken, 0, 1000),
        fetchUsers(accessToken, 0, 1000)
      ]);
      setManagers(managersData);
      setUsers(usersData);
    } catch (err) {
      console.error('Failed to load managers/users:', err);
    }
  };

  const handleAddMetric = () => {
    const newMetric = {
      metricType: 'SALES_REVENUE',
      unit: 'INR',
      totalValue: 0,
      partialAllowed: true,
      order: metrics.length + 1,
      milestones: [{
        percentage: 100,
        userPoints: 0,
        managerPoints: 0,
        rewardManager: true,
        order: 1
      }]
    };
    setMetrics([...metrics, newMetric]);
  };

  const handleRemoveMetric = (index: number) => {
    const updated = metrics.filter((_, i) => i !== index);
    // Reorder remaining metrics
    updated.forEach((metric, i) => {
      metric.order = i + 1;
    });
    setMetrics(updated);
  };

  const handleMetricChange = (index: number, field: string, value: any) => {
    const updated = [...metrics];
    updated[index] = { ...updated[index], [field]: value };
    setMetrics(updated);
  };

  const handleMilestoneChange = (metricIndex: number, milestoneIndex: number, field: string, value: any) => {
    const updated = [...metrics];
    updated[metricIndex].milestones[milestoneIndex] = {
      ...updated[metricIndex].milestones[milestoneIndex],
      [field]: value
    };
    setMetrics(updated);
  };

  const handleAddManager = (managerId: number) => {
    if (!managerIds.includes(managerId)) {
      setManagerIds([...managerIds, managerId]);
    }
  };

  const handleRemoveManager = (managerId: number) => {
    setManagerIds(managerIds.filter(id => id !== managerId));
  };

  const handleAddParticipant = (participantId: number) => {
    if (!participantIds.includes(participantId)) {
      setParticipantIds([...participantIds, participantId]);
    }
  };

  const handleRemoveParticipant = (participantId: number) => {
    setParticipantIds(participantIds.filter(id => id !== participantId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      
      const updateData = {
        programBudget,
        managerIds,
        participantIds,
        programTargetConfigRequest: {
          targetScope,
          metrics
        }
      };

      await updateProgramPostPublish(programId, updateData);
      router.push(`/programs/admin/viewPrograms/${programId}`);
    } catch (err: any) {
      alert(err.message || 'Failed to update program');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading program details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-600">{error}</div>
      </div>
    );
  }

  if (!program) return null;

  return (
    <div className="container mx-auto px-6 py-8 max-w-5xl">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft size={20} />
        Back
      </button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Program</h1>
        <p className="text-gray-600">{program.name}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Budget Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Budget</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Program Budget (Points)
            </label>
            <input
              type="number"
              value={programBudget}
              onChange={(e) => setProgramBudget(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
              required
            />
          </div>
        </div>

        {/* Manager IDs Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Assigned Managers</h2>
          
          {/* Selected Managers - Only Show to Deselect */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Managers (Click X to remove)
            </label>
            <div className="flex flex-wrap gap-2">
              {managerIds.length === 0 ? (
                <p className="text-sm text-gray-500">No managers assigned</p>
              ) : (
                managerIds.map(managerId => {
                  const manager = managers.find(m => m.id === managerId);
                  return (
                    <div
                      key={managerId}
                      className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-800 rounded-full text-sm"
                    >
                      <span>
                        {manager ? (manager.name || manager.email) : `Manager ID: ${managerId}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveManager(managerId)}
                        className="text-gray-600 hover:text-red-600"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Participant IDs Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Assigned Participants</h2>
          
          {/* Selected Participants - Only Show to Deselect */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Participants (Click X to remove)
            </label>
            <div className="flex flex-wrap gap-2">
              {participantIds.length === 0 ? (
                <p className="text-sm text-gray-500">No participants assigned</p>
              ) : (
                participantIds.map(participantId => {
                  const user = users.content.find((u: any) => u.id === participantId);
                  return (
                    <div
                      key={participantId}
                      className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-800 rounded-full text-sm"
                    >
                      <span>
                        {user ? (user.name || user.email) : `User ID: ${participantId}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveParticipant(participantId)}
                        className="text-gray-600 hover:text-red-600"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Target Scope Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Target Scope</h2>
          <select
            value={targetScope}
            onChange={(e) => setTargetScope(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          >
            <option value="DEPARTMENT">Department</option>
            <option value="INDIVIDUAL">Individual</option>
          </select>
        </div>

        {/* Metrics Section */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Metrics</h2>
            <button
              type="button"
              onClick={handleAddMetric}
              className="flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800"
            >
              <Plus size={18} />
              Add Metric
            </button>
          </div>

          {metrics.map((metric, metricIndex) => (
            <div key={metricIndex} className="border border-gray-200 rounded-lg p-4 mb-4">
              <div className="flex items-start justify-between mb-4">
                <h3 className="font-medium text-gray-900">Metric {metricIndex + 1}</h3>
                <button
                  type="button"
                  onClick={() => handleRemoveMetric(metricIndex)}
                  className="text-red-600 hover:text-red-800"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Metric Type</label>
                  <select
                    value={metric.metricType}
                    onChange={(e) => handleMetricChange(metricIndex, 'metricType', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  >
                    <option value="SALES_REVENUE">Sales Revenue</option>
                    <option value="UNITS_SOLD">Units Sold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                  <select
                    value={metric.unit}
                    onChange={(e) => handleMetricChange(metricIndex, 'unit', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  >
                    <option value="INR">INR</option>
                    <option value="UNITS">Units</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Value</label>
                  <input
                    type="number"
                    value={metric.totalValue}
                    onChange={(e) => handleMetricChange(metricIndex, 'totalValue', Number(e.target.value))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Partial Allowed</label>
                  <input
                    type="checkbox"
                    checked={metric.partialAllowed}
                    onChange={(e) => handleMetricChange(metricIndex, 'partialAllowed', e.target.checked)}
                    className="w-5 h-5 mt-2"
                  />
                </div>
              </div>

              {/* Milestones */}
              {metric.milestones.map((milestone: any, milestoneIndex: number) => (
                <div key={milestoneIndex} className="bg-gray-50 rounded-lg p-4 mt-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Milestone {milestoneIndex + 1}</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Percentage</label>
                      <input
                        type="number"
                        value={milestone.percentage}
                        onChange={(e) => handleMilestoneChange(metricIndex, milestoneIndex, 'percentage', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">User Points</label>
                      <input
                        type="number"
                        value={milestone.userPoints}
                        onChange={(e) => handleMilestoneChange(metricIndex, milestoneIndex, 'userPoints', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Manager Points</label>
                      <input
                        type="number"
                        value={milestone.managerPoints}
                        onChange={(e) => handleMilestoneChange(metricIndex, milestoneIndex, 'managerPoints', Number(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Reward Manager</label>
                      <input
                        type="checkbox"
                        checked={milestone.rewardManager}
                        onChange={(e) => handleMilestoneChange(metricIndex, milestoneIndex, 'rewardManager', e.target.checked)}
                        className="w-5 h-5 mt-2"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
