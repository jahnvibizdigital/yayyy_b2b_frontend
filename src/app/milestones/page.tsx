"use client";
import React, { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { API_BASE_URL } from "@/config/api";

interface MilestoneData {
  type: string;
  name: string;
  points: number;
  description: string;
}

interface Milestone extends MilestoneData {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export default function Page() {
  const [formData, setFormData] = useState<MilestoneData>({
    type: "",
    name: "",
    points: 0,
    description: ""
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loadingMilestones, setLoadingMilestones] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<MilestoneData>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<{ show: boolean; id: number | null; name: string }>({
    show: false,
    id: null,
    name: ''
  });
  const [activeTab, setActiveTab] = useState<'create' | 'manage'>('create');

  const milestoneTypes = [
    { 
      value: "BIRTHDAY", 
      label: "Birthday Celebration", 
      icon: "🎂",
      color: "from-pink-500 to-rose-500",
      bgColor: "bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20"
    },
    { 
      value: "ANNIVERSARY", 
      label: "Work Anniversary", 
      icon: "🏆",
      color: "from-blue-500 to-blue-500",
      bgColor: "bg-gradient-to-r from-blue-50 to-blue-50 dark:from-blue-900/20 dark:to-blue-900/20"
    }
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'points' ? Number(value) : value
    }));
  };

  const createMilestone = async (data: MilestoneData) => {
    const baseUrl = API_BASE_URL;
    const token = localStorage.getItem('accessToken') || '';
    
    const response = await fetch(`${baseUrl}/api/v1/milestones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      let errorMessage = `Failed to create milestone: ${response.statusText}`;
      try {
        const errorData = await response.json();
        if (errorData.message) {
          errorMessage = errorData.message;
        }
      } catch (e) {
        // If JSON parsing fails, use the default error message
      }
      throw new Error(errorMessage);
    }

    return response.json();
  };

  const fetchMilestones = async () => {
    setLoadingMilestones(true);
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem('accessToken') || '';
      const tenantId = localStorage.getItem('tenantId') || ''; 
      const response = await fetch(`${baseUrl}/api/v1/milestones?tenantId=${tenantId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch milestones: ${response.statusText}`);
      }

      const data = await response.json();
      setMilestones(data);
    } catch (error) {
      console.error('Failed to fetch milestones:', error);
      setMessage({ type: 'error', text: 'Failed to load milestones' });
    } finally {
      setLoadingMilestones(false);
    }
  };

  useEffect(() => {
    fetchMilestones();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      await createMilestone(formData);
      setMessage({ type: 'success', text: 'Milestone created successfully!' });
      setFormData({ type: "", name: "", points: 0, description: "" });
      fetchMilestones();
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Failed to create milestone' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (milestone: Milestone) => {
    setEditingId(milestone.id);
    setEditData({
      type: milestone.type,
      name: milestone.name,
      points: milestone.points,
      description: milestone.description
    });
  };

  const handleEditChange = (field: keyof MilestoneData, value: string | number) => {
    setEditData(prev => ({
      ...prev,
      [field]: field === 'points' ? Number(value) : value
    }));
  };

  const handleSave = async (id: number) => {
    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem('accessToken') || '';
      
      const response = await fetch(`${baseUrl}/api/v1/milestones/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(editData),
      });

      if (!response.ok) {
        let errorMessage = `Failed to update milestone: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (e) {
          // If JSON parsing fails, use the default error message
        }
        throw new Error(errorMessage);
      }

      setEditingId(null);
      setEditData({});
      fetchMilestones();
      setMessage({ type: 'success', text: 'Milestone updated successfully!' });
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Failed to update milestone' 
      });
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditData({});
  };

  const handleDelete = (milestone: Milestone) => {
    setDeleteConfirm({
      show: true,
      id: milestone.id,
      name: milestone.name
    });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.id) return;

    try {
      const baseUrl = API_BASE_URL;
      const token = localStorage.getItem('accessToken') || '';
      
      const response = await fetch(`${baseUrl}/api/v1/milestones/${deleteConfirm.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        let errorMessage = `Failed to delete milestone: ${response.statusText}`;
        try {
          const errorData = await response.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (e) {
          // If JSON parsing fails, use the default error message
        }
        throw new Error(errorMessage);
      }

      setDeleteConfirm({ show: false, id: null, name: '' });
      fetchMilestones();
      setMessage({ type: 'success', text: 'Milestone deleted successfully!' });
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Failed to delete milestone' 
      });
      setDeleteConfirm({ show: false, id: null, name: '' });
    }
  };

  const cancelDelete = () => {
    setDeleteConfirm({ show: false, id: null, name: '' });
  };

  const getTypeConfig = (type: string) => {
    return milestoneTypes.find(t => t.value === type) || milestoneTypes[0];
  };

  const totalPoints = milestones.reduce((sum, milestone) => sum + milestone.points, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-blue-50 dark:from-gray-900 dark:via-slate-900 dark:to-blue-900">
      <Breadcrumb pageName="Milestones" />

      {/* Floating Message */}
      {message && (
        <div className={`fixed top-20 right-6 z-50 p-4 rounded-xl shadow-2xl backdrop-blur-lg border transition-all duration-500 transform ${
          message.type === 'success' 
            ? 'bg-emerald-50/90 dark:bg-emerald-900/90 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200' 
            : 'bg-red-50/90 dark:bg-red-900/90 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
        }`}>
          <div className="flex items-center space-x-3">
            <div className={`w-2 h-2 rounded-full ${message.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'} animate-pulse`}></div>
            <span className="font-medium">{message.text}</span>
            <button 
              onClick={() => setMessage(null)}
              className="ml-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 max-w-md mx-4 shadow-2xl transform animate-in zoom-in-95 duration-300">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Delete Milestone</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Are you sure you want to delete <span className="font-semibold">"{deleteConfirm.name}"</span>? This action cannot be undone.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={cancelDelete}
                  className="flex-1 px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl font-medium transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 px-4 py-2 text-white bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 rounded-xl font-medium transition-all duration-200 shadow-lg hover:shadow-xl"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-blue-600/10 dark:from-blue-600/5 dark:to-blue-600/5"></div>
        <div className="relative max-w-7xl mx-auto px-6 py-12">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-r from-blue-500 to-blue-500 rounded-2xl mb-6 shadow-2xl">
              <span className="text-3xl">🎯</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 to-blue-600 bg-clip-text text-transparent  dark:text-white mb-4">
              Milestone Management
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Create and manage employee milestones to celebrate achievements and special occasions
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-6 shadow-lg border border-white/20 dark:border-gray-700/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Milestones</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">{milestones.length}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                  <span className="text-xl">📋</span>
                </div>
              </div>
            </div>
            <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-6 shadow-lg border border-white/20 dark:border-gray-700/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Points</p>
                  <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{totalPoints}</p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center">
                  <span className="text-xl">💎</span>
                </div>
              </div>
            </div>
            <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-6 shadow-lg border border-white/20 dark:border-gray-700/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Average Points</p>
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                    {milestones.length > 0 ? Math.round(totalPoints / milestones.length) : 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                  <span className="text-xl">⭐</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-7xl mx-auto px-6 mb-8">
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-2 shadow-lg border border-white/20 dark:border-gray-700/50 inline-flex">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
              activeTab === 'create'
                ? 'bg-gradient-to-r from-blue-500 to-blue-500 text-white shadow-lg'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Create Milestone
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
              activeTab === 'manage'
                ? 'bg-gradient-to-r from-blue-500 to-blue-500 text-white shadow-lg'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Manage Milestones
          </button>
        </div>
      </div>

      {/* Content Based on Active Tab */}
      <div className="max-w-7xl mx-auto px-6 pb-12">
        {activeTab === 'create' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Guidelines */}
            <div className="space-y-6">
              <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-8 shadow-lg border border-white/20 dark:border-gray-700/50">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">📚 Guidelines</h2>
                <div className="space-y-4">
                  {[
                    { icon: "🎯", title: "Choose Type", desc: "Select the appropriate milestone category" },
                    { icon: "💎", title: "Set Points", desc: "Assign meaningful point values" },
                    { icon: "✏️", title: "Add Details", desc: "Provide clear name and description" }
                  ].map((item, index) => (
                    <div key={index} className="flex items-start space-x-4 p-4 rounded-xl bg-white/50 dark:bg-gray-700/50 border border-gray-200/50 dark:border-gray-600/50">
                      <div className="text-2xl">{item.icon}</div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Milestone Types */}
              <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-8 shadow-lg border border-white/20 dark:border-gray-700/50">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">🏷️ Milestone Types</h2>
                <div className="space-y-4">
                  {milestoneTypes.map((type) => (
                    <div key={type.value} className={`p-4 rounded-xl ${type.bgColor} border border-gray-200/50 dark:border-gray-600/50`}>
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{type.icon}</span>
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">{type.label}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {type.value === 'BIRTHDAY' ? 'Celebrate employee birthdays' : 'Recognize work anniversaries'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Creation Form */}
            <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl p-8 shadow-lg border border-white/20 dark:border-gray-700/50">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">✨ Create Milestone</h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Type Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Milestone Type</label>
                  <div className="grid grid-cols-1 gap-3">
                    {milestoneTypes.map((type) => (
                      <label key={type.value} className={`relative cursor-pointer`}>
                        <input
                          type="radio"
                          name="type"
                          value={type.value}
                          checked={formData.type === type.value}
                          onChange={handleInputChange}
                          className="sr-only"
                        />
                        <div className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                          formData.type === type.value
                            ? `bg-gradient-to-r ${type.color} text-white border-transparent shadow-lg`
                            : 'bg-white/50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                        }`}>
                          <div className="flex items-center space-x-3">
                            <span className="text-2xl">{type.icon}</span>
                            <span className="font-medium">{type.label}</span>
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Name Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Milestone Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Birthday Celebration Bonus"
                    className="w-full p-4 bg-white/50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>

                {/* Points Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points Reward</label>
                  <div className="relative">
                    <input
                      type="number"
                      name="points"
                      value={formData.points || ''}
                      onChange={handleInputChange}
                      required
                      min="0"
                      placeholder="100"
                      className="w-full p-4 bg-white/50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 pl-12"
                    />
                    <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-emerald-500">
                      💎
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex justify-between items-center">
                    Description
                    <span className="text-xs text-gray-400 ml-2">{formData.description.length}/255</span>
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    rows={3}
                    maxLength={255}
                    placeholder="Describe when and why this milestone is awarded..."
                    className="w-full p-4 bg-white/50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 px-6 bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Creating...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-2">
                      <span>✨</span>
                      <span>Create Milestone</span>
                    </div>
                  )}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* Manage Milestones */
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-lg rounded-2xl shadow-lg border border-white/20 dark:border-gray-700/50 overflow-hidden">
            <div className="p-8 border-b border-gray-200/50 dark:border-gray-700/50">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">🎯 Milestone Management</h2>
                <button
                  onClick={fetchMilestones}
                  disabled={loadingMilestones}
                  className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-white font-medium rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50"
                >
                  {loadingMilestones ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      <span>Refreshing...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <span>🔄</span>
                      <span>Refresh</span>
                    </div>
                  )}
                </button>
              </div>
            </div>

            {loadingMilestones ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Loading milestones...</p>
                </div>
              </div>
            ) : milestones.length === 0 ? (
              <div className="text-center py-20">
                <div className="text-6xl mb-4">🎯</div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No Milestones Yet</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Create your first milestone to get started!</p>
                <button
                  onClick={() => setActiveTab('create')}
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-500 hover:from-blue-600 hover:to-blue-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  Create Milestone
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50/50 dark:bg-gray-700/50">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Name</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Points</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200/50 dark:divide-gray-700/50">
                    {milestones.map((milestone) => {
                      const typeConfig = getTypeConfig(milestone.type);
                      return (
                        <tr key={milestone.id} className="hover:bg-white/50 dark:hover:bg-gray-700/30 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            {editingId === milestone.id ? (
                              <select
                                value={editData.type || milestone.type}
                                onChange={(e) => handleEditChange('type', e.target.value)}
                                className="w-full p-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                              >
                                {milestoneTypes.map((type) => (
                                  <option key={type.value} value={type.value}>{type.label}</option>
                                ))}
                              </select>
                            ) : (
                              <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r ${typeConfig.color} text-white`}>
                                <span className="mr-2">{typeConfig.icon}</span>
                                {typeConfig.label}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {editingId === milestone.id ? (
                              <input
                                type="text"
                                value={editData.name || milestone.name}
                                onChange={(e) => handleEditChange('name', e.target.value)}
                                className="w-full p-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                              />
                            ) : (
                              <div className="font-medium text-gray-900 dark:text-white">{milestone.name}</div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {editingId === milestone.id ? (
                              <input
                                type="number"
                                value={editData.points !== undefined ? editData.points : milestone.points}
                                onChange={(e) => handleEditChange('points', e.target.value)}
                                min="0"
                                className="w-full p-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
                              />
                            ) : (
                              <div className="flex items-center space-x-2">
                                <span className="text-lg">💎</span>
                                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{milestone.points}</span>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {editingId === milestone.id ? (
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => handleSave(milestone.id)}
                                  className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium rounded-lg transition-colors"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={handleCancel}
                                  className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white text-xs font-medium rounded-lg transition-colors"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => handleEdit(milestone)}
                                  className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs font-medium rounded-lg transition-colors"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDelete(milestone)}
                                  className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-xs font-medium rounded-lg transition-colors"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
