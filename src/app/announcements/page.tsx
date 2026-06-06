"use client";

import { useState, useEffect } from "react";
import { fetchAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement } from "@/lib/announcementsApi";
import { fetchTeams } from "@/lib/teamsApi";
import { fetchDepartments } from "@/lib/departmentsApi";
import { Announcement, CreateAnnouncementRequest } from "@/types/announcement";
import { Team } from "@/types/team";
import LoadingOverlay from "@/components/LoadingOverlay";

// Helper function to get access token (adjust based on your auth implementation)
const getAccessToken = () => {
  return localStorage.getItem('accessToken') || '';
};

// Helper function to get today's date in YYYY-MM-DD format
const getTodayDate = () => {
  return new Date().toISOString().split('T')[0];
};

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    startDate: "",
    endDate: "",
    teamIds: [] as number[],
    departmentIds: [] as number[],
  });

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async () => {
    const accessToken = getAccessToken();
    const tenantId = Number(localStorage.getItem("tenantId"));
    if (!accessToken) {
      showToast("No access token found. Please log in.", "error");
      return;
    }
    
    try {
      setLoading(true);
      const [announcementsData, teamsData, departmentsData] = await Promise.all([
        fetchAnnouncements(accessToken),
        fetchTeams(accessToken, tenantId),
        fetchDepartments(accessToken),
      ]);
      
      setAnnouncements(announcementsData);
      setTeams(teamsData);
      // Extract content array from paginated response
      setDepartments(departmentsData.content || departmentsData.data || departmentsData);
    } catch (error) {
      console.error("Error loading data:", error);
      showToast("Failed to load data", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const accessToken = getAccessToken();
    if (!accessToken) return;

    // Validate dates
    if (!formData.startDate || !formData.endDate) {
      showToast("Please select both start and end dates", "error");
      return;
    }

    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    
    if (end < start) {
      showToast("End date must be on or after start date", "error");
      return;
    }

    // Close modal and reset form immediately
    setIsModalOpen(false);
    resetForm();

    try {
      setLoading(true);
      
      // Convert dates to DD-MM-YYYY format for API
      const formatDateToDDMMYYYY = (dateStr: string) => {
        const date = new Date(dateStr);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
      };
      
      const requestData: CreateAnnouncementRequest = {
        title: formData.title,
        message: formData.message,
        startAt: formatDateToDDMMYYYY(formData.startDate),
        endAt: formatDateToDDMMYYYY(formData.endDate),
        teamIds: formData.teamIds,
        departmentIds: formData.departmentIds,
      };

      if (editingAnnouncement) {
        await updateAnnouncement(editingAnnouncement.id, requestData, accessToken);
        showToast("Announcement updated successfully", "success");
      } else {
        await createAnnouncement(requestData, accessToken);
        showToast("Announcement created successfully", "success");
      }

      await loadData();
    } catch (error: any) {
      showToast(error.message || "Failed to save announcement", "error");
      setLoading(false);
    }
  };

  const handleEdit = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    
    // Convert ISO strings to local date format for input (YYYY-MM-DD)
    const startDate = announcement.startAt.split('T')[0];
    const endDate = announcement.endAt.split('T')[0];
    
    setFormData({
      title: announcement.title,
      message: announcement.message,
      startDate: startDate,
      endDate: endDate,
      teamIds: announcement.teamIds,
      departmentIds: announcement.departmentIds,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    const accessToken = getAccessToken();
    if (!accessToken || !confirm("Delete this announcement?")) return;

    try {
      setLoading(true);
      await deleteAnnouncement(id, accessToken);
      showToast("Announcement deleted successfully", "success");
      await loadData();
    } catch (error: any) {
      showToast(error.message || "Failed to delete announcement", "error");
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      message: "",
      startDate: "",
      endDate: "",
      teamIds: [],
      departmentIds: [],
    });
    setEditingAnnouncement(null);
  };

  const getTeamNames = (teamIds: number[]) => {
    if (teamIds.length === 0) return "None";
    return teamIds
      .map(id => {
        const team = teams.find(t => Number(t.id) === id);
        return team?.name || `Unknown Team (${id})`;
      })
      .join(", ");
  };

  const getDepartmentNames = (departmentIds: number[]) => {
    if (departmentIds.length === 0) return "None";
    return departmentIds
      .map(id => {
        const dept = departments.find(d => d.id === id);
        return dept?.name || `Unknown Department (${id})`;
      })
      .join(", ");
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      ONGOING: 'bg-green-100 text-green-800',
      UPCOMING: 'bg-blue-100 text-blue-800',
      EXPIRED: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  return (
    <>
      {loading && <LoadingOverlay />}
      {toast && (
        <div className={`fixed top-4 right-4 px-6 py-3 rounded-lg shadow-lg z-50 ${
          toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.message}
        </div>
      )}
      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Announcements</h1>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Create Announcement
          </button>
        </div>

        <div className="grid gap-4">
          {announcements.map((announcement) => (
            <div key={announcement.id} className="border rounded p-4 bg-white shadow">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-bold text-lg">{announcement.title}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadge(announcement.status)}`}>
                      {announcement.status}
                    </span>
                  </div>
                  <p className="text-gray-600 mt-2">{announcement.message}</p>
                  <div className="text-sm text-gray-500 mt-3 space-y-1">
                    <div>
                      <span className="font-medium">Start:</span> {formatDate(announcement.startAt)}
                      <span className="ml-4 font-medium">End:</span> {formatDate(announcement.endAt)}
                    </div>
                    <div>
                      <span className="font-medium">Teams:</span> {getTeamNames(announcement.teamIds)}
                      <span className="ml-4 font-medium">Departments:</span> {getDepartmentNames(announcement.departmentIds)}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => handleEdit(announcement)}
                    className="text-blue-600 hover:underline text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(announcement.id)}
                    className="text-red-600 hover:underline text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
          {announcements.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No announcements found. Create your first announcement!
            </div>
          )}
        </div>

        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <h2 className="text-xl font-bold mb-4">
                {editingAnnouncement ? "Edit" : "Create"} Announcement
              </h2>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Title</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full border rounded px-3 py-2"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Message</label>
                    <textarea
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="w-full border rounded px-3 py-2 h-24"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Start Date</label>
                      <input
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        min={getTodayDate()}
                        className="w-full border rounded px-3 py-2"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">End Date</label>
                      <input
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        min={formData.startDate || getTodayDate()}
                        className="w-full border rounded px-3 py-2"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Teams</label>
                    <select
                      multiple
                      value={formData.teamIds.map(String)}
                      onChange={(e) => {
                        const selected = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                        setFormData({ ...formData, teamIds: selected });
                      }}
                      className="w-full border rounded px-3 py-2 h-32"
                    >
                      {teams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Departments</label>
                    <select
                      multiple
                      value={formData.departmentIds.map(String)}
                      onChange={(e) => {
                        const selected = Array.from(e.target.selectedOptions, option => parseInt(option.value));
                        setFormData({ ...formData, departmentIds: selected });
                      }}
                      className="w-full border rounded px-3 py-2 h-32"
                    >
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">Hold Ctrl/Cmd to select multiple</p>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                  >
                    {editingAnnouncement ? "Update" : "Create"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      resetForm();
                    }}
                    className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
