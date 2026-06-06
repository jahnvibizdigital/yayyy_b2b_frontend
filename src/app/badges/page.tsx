"use client";
import React, { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { API_BASE_URL } from "@/config/api";
import { Badge, PaginatedBadgesResponse, fetchBadges, createBadge, updateBadge, deleteBadge } from "@/lib/badgesApi";

export default function Page() {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiLoading, setApiLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingBadge, setEditingBadge] = useState<Badge | null>(null);
  const [imageErrors, setImageErrors] = useState<Set<number>>(new Set());
  
  // Error handling state
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [formData, setFormData] = useState({
    name: "",
    expiryDate: "",
    image: null as File | null,
    badgeType: "adminOnly" as "adminOnly" | "peerToPeer",
  });
  const [currentImageUrl, setCurrentImageUrl] = useState<string | null>(null);

  const loadBadges = async (page: number = currentPage) => {
    try {
      setLoading(true);
      setError(null);
      const data: PaginatedBadgesResponse = await fetchBadges(page, pageSize);
      setBadges(data.content);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
      setCurrentPage(data.page);
    } catch (error: any) {
      console.error("Error fetching badges:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to load badges. Please try again.";
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiLoading(true);
    setError(null);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("expiryDate", formData.expiryDate);
      
      // Set isAdminOnly and isPeerToPeer based on badgeType selection (mutually exclusive)
      const isAdminOnly = formData.badgeType === "adminOnly";
      const isPeerToPeer = formData.badgeType === "peerToPeer";
      
      formDataToSend.append("isAdminOnly", String(isAdminOnly));
      formDataToSend.append("isPeerToPeer", String(isPeerToPeer));
      
      if (formData.image) {
        formDataToSend.append("image", formData.image);
      }

      await createBadge(formDataToSend);
      setShowModal(false);
      resetForm();
      setSuccessMessage("Badge created successfully!");
      setTimeout(() => setSuccessMessage(null), 5000);
      await loadBadges(0); // Reset to first page after creation
      setCurrentPage(0);
    } catch (error: any) {
      console.error("Error creating badge:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to create badge. Please try again.";
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
      setShowModal(false);
      resetForm();
    } finally {
      setApiLoading(false);
    }
  };

  const handleUpdateBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBadge) return;

    setApiLoading(true);
    setError(null);
    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("expiryDate", formData.expiryDate);
      
      // Set isAdminOnly and isPeerToPeer based on badgeType selection (mutually exclusive)
      const isAdminOnly = formData.badgeType === "adminOnly";
      const isPeerToPeer = formData.badgeType === "peerToPeer";
      
      formDataToSend.append("isAdminOnly", String(isAdminOnly));
      formDataToSend.append("isPeerToPeer", String(isPeerToPeer));
      
      if (formData.image) {
        formDataToSend.append("image", formData.image);
      }

      await updateBadge(editingBadge.id, formDataToSend);
      setShowModal(false);
      resetForm();
      setEditingBadge(null);
      setSuccessMessage("Badge updated successfully!");
      setTimeout(() => setSuccessMessage(null), 5000);
      await loadBadges();
    } catch (error: any) {
      console.error("Error updating badge:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to update badge. Please try again.";
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
      setShowModal(false);
      resetForm();
      setEditingBadge(null);
    } finally {
      setApiLoading(false);
    }
  };

  const handleDeleteBadge = async (id: number) => {
    if (!confirm("Are you sure you want to delete this badge?")) return;

    setApiLoading(true);
    setError(null);
    try {
      await deleteBadge(id);
      setSuccessMessage("Badge deleted successfully!");
      setTimeout(() => setSuccessMessage(null), 5000);
      await loadBadges();
    } catch (error: any) {
      console.error("Error deleting badge:", error);
      const errorMessage = error?.response?.data?.message || error?.message || "Failed to delete badge. Please try again.";
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
    } finally {
      setApiLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      expiryDate: "",
      image: null,
      badgeType: "adminOnly",
    });
    setCurrentImageUrl(null);
  };

  const handleEdit = (badge: Badge) => {
    setEditingBadge(badge);
    // Format date to YYYY-MM-DD for date input
    const formatDateForInput = (dateString: string) => {
      const date = new Date(dateString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    // Determine badge type based on isAdminOnly and isPeerToPeer (mutually exclusive)
    const badgeType: "adminOnly" | "peerToPeer" = badge.isAdminOnly ? "adminOnly" : "peerToPeer";
    
    setFormData({
      name: badge.name,
      expiryDate: formatDateForInput(badge.expiryDate),
      image: null,
      badgeType: badgeType,
    });
    setCurrentImageUrl(badge.image ? getImageUrl(badge.image) : null);
    setShowModal(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, files } = e.target as HTMLInputElement;
    if (name === "image" && files) {
      setFormData((prev) => ({ ...prev, image: files[0] }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleImageError = (badgeId: number) => {
    setImageErrors((prev) => new Set(prev).add(badgeId));
  };

  const getImageUrl = (imageUrl: string) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith("/")) {
      return `${API_BASE_URL}${imageUrl}`;
    }
    if (imageUrl.startsWith("http")) {
      return imageUrl;
    }
    return `${API_BASE_URL}/${imageUrl}`;
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 0 && newPage < totalPages) {
      setCurrentPage(newPage);
      loadBadges(newPage);
    }
  };

  useEffect(() => {
    loadBadges();
  }, []);

  return (
    <>
      <Breadcrumb pageName="Badges" />

      {/* Success Toast Notification */}
      {successMessage && (
        <div className="fixed top-4 right-4 z-[9999999] animate-slide-in-right">
          <div className="flex items-start gap-4 rounded-xl bg-green-50 dark:bg-green-900/20 border-2 border-green-500 p-4 shadow-2xl max-w-md">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-green-800 dark:text-green-200 mb-1">Success</h4>
              <p className="text-sm text-green-700 dark:text-green-300 break-words">{successMessage}</p>
            </div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="flex-shrink-0 text-green-500 hover:text-green-700 dark:text-green-400 dark:hover:text-green-200 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Error Toast Notification */}
      {error && (
        <div className="fixed top-4 right-4 z-[9999999] animate-slide-in-right">
          <div className="flex items-start gap-4 rounded-xl bg-red-50 dark:bg-red-900/20 border-2 border-red-500 p-4 shadow-2xl max-w-md">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-red-800 dark:text-red-200 mb-1">Error</h4>
              <p className="text-sm text-red-700 dark:text-red-300 break-words">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="flex-shrink-0 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-200 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Header Section */}
        <div className="rounded-2xl border border-stroke bg-white dark:bg-gray-900 px-6 py-8 shadow-lg dark:border-gray-700">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-primary mb-2 dark:text-white">
                Badges Management
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Create, manage and organize your digital badges with style · {totalElements} total badges
              </p>
            </div>
            <button
              onClick={() => {
                resetForm();
                setEditingBadge(null);
                setShowModal(true);
              }}
              className="group inline-flex items-center gap-2 rounded-xl bg-primary py-3 px-6 text-center font-medium text-white hover:bg-primary/90 hover:shadow-xl hover:scale-105 transition-all duration-300 shadow-lg"
            >
              <svg
                className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add New Badge
            </button>
          </div>
        </div>

        {/* Badges Grid */}
        <div className="rounded-2xl border border-stroke bg-white p-6 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="relative mb-6">
                <div className="w-20 h-20 border-4 border-primary/30 rounded-full animate-spin"></div>
                <div className="absolute top-0 left-0 w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
              <p className="text-xl font-medium text-gray-600 dark:text-gray-400">Loading badges...</p>
            </div>
          ) : badges.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6">
                <svg
                  className="w-12 h-12 text-primary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                  />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-black dark:text-white mb-3">
                No badges found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-8 text-center max-w-md">
                Start building your badge collection! Create your first badge to recognize achievements and milestones.
              </p>
              <button
                onClick={() => {
                  resetForm();
                  setEditingBadge(null);
                  setShowModal(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-primary py-3 px-6 text-white hover:bg-primary/90 hover:shadow-xl hover:scale-105 transition-all duration-300 dark:text-white shadow-lg"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Create Your First Badge
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {badges.map((badge, index) => (
                  <div
                    key={badge.id}
                    className="group relative bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden transform hover:-translate-y-2 min-w-0"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    {/* Badge Image Section */}
                    <div className="relative aspect-square bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/30 dark:from-gray-800 dark:via-blue-900/30 dark:to-purple-900/30 flex items-center justify-center p-8 overflow-hidden">
                    
                    {/* Animated Background Pattern */}
                    <div className="absolute inset-0 opacity-20">
                      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-primary/10 via-transparent to-purple-500/10 animate-pulse"></div>
                      <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/5 rounded-full blur-2xl animate-bounce" style={{ animationDuration: '3s' }}></div>
                      <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-purple-500/5 rounded-full blur-xl animate-bounce" style={{ animationDuration: '4s', animationDelay: '0.5s' }}></div>
                    </div>
                    
                    {/* Floating Particles */}
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute top-6 left-8 w-1 h-1 bg-primary/40 rounded-full animate-ping"></div>
                      <div className="absolute top-12 right-12 w-1.5 h-1.5 bg-purple-500/40 rounded-full animate-ping" style={{ animationDelay: '1s' }}></div>
                      <div className="absolute bottom-16 left-6 w-1 h-1 bg-blue-500/40 rounded-full animate-ping" style={{ animationDelay: '2s' }}></div>
                      <div className="absolute bottom-8 right-16 w-0.5 h-0.5 bg-green-500/40 rounded-full animate-ping" style={{ animationDelay: '0.5s' }}></div>
                      <div className="absolute top-1/3 left-4 w-0.5 h-0.5 bg-yellow-500/40 rounded-full animate-ping" style={{ animationDelay: '1.5s' }}></div>
                    </div>
                    
                    {/* Decorative Geometric Elements */}
                    <div className="absolute top-4 right-4 w-3 h-3 bg-primary/30 rounded-full animate-pulse transform rotate-45"></div>
                    <div className="absolute top-6 right-2 w-1 h-1 bg-primary/50 rotate-45 animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                    <div className="absolute bottom-4 left-4 w-2 h-2 bg-purple-500/30 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
                    <div className="absolute bottom-2 left-6 w-1 h-4 bg-gradient-to-t from-purple-500/20 to-transparent animate-pulse" style={{ animationDelay: '1.5s' }}></div>
                    <div className="absolute top-1/2 left-2 w-6 h-0.5 bg-gradient-to-r from-transparent via-primary/20 to-transparent animate-pulse" style={{ animationDelay: '2s' }}></div>
                    <div className="absolute top-1/2 right-2 w-4 h-0.5 bg-gradient-to-r from-purple-500/20 to-transparent animate-pulse" style={{ animationDelay: '0.8s' }}></div>
                    
                    <div className="relative">
                      {/* Animated Rings */}
                      <div className="absolute inset-0 -m-8">
                        <div className="absolute inset-0 border-2 border-primary/20 rounded-full animate-spin" style={{ animationDuration: '8s' }}></div>
                        <div className="absolute inset-4 border border-purple-500/20 rounded-full animate-spin" style={{ animationDuration: '6s', animationDirection: 'reverse' }}></div>
                        <div className="absolute inset-6 border border-blue-500/15 rounded-full animate-pulse"></div>
                      </div>
                      
                      {/* Glowing Background */}
                      <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-purple-500/20 to-blue-500/20 rounded-full blur-xl opacity-30 group-hover:opacity-60 transition-opacity duration-500 scale-150 animate-pulse"></div>
                      
                      {/* Main Badge Container */}
                      <div className="relative">
                        {badge.image && !imageErrors.has(badge.id) ? (
                          <div className="relative">
                            {/* Shimmer Effect Overlay */}
                            <div className="absolute inset-0 rounded-full overflow-hidden">
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000 ease-out"></div>
                            </div>
                            
                            <img
                              src={getImageUrl(badge.image) || undefined}
                              alt={badge.name}
                              className="relative w-24 h-24 rounded-full object-cover shadow-2xl group-hover:scale-110 transition-all duration-500 border-4 border-white dark:border-gray-600 group-hover:border-primary/50 group-hover:shadow-primary/25"
                              onError={() => handleImageError(badge.id)}
                              onLoad={() => {
                                setImageErrors((prev) => {
                                  const newSet = new Set(prev);
                                  newSet.delete(badge.id);
                                  return newSet;
                                });
                              }}
                            />
                            
                            {/* Success Glow Effect */}
                            <div className="absolute inset-0 rounded-full bg-green-400/20 scale-110 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md"></div>
                          </div>
                        ) : (
                          <div className="relative">
                            {/* No Image Container with Enhanced Design */}
                            <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-primary/20 via-purple-500/20 to-blue-500/20 shadow-2xl group-hover:scale-110 transition-all duration-500 border-4 border-white dark:border-gray-600 group-hover:border-primary/50 flex items-center justify-center overflow-hidden">
                              
                              {/* Animated Background Pattern */}
                              <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-purple-500/10 animate-pulse"></div>
                              
                              {/* Floating Icon Background */}
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-16 h-16 bg-primary/5 rounded-full animate-ping"></div>
                              </div>
                              
                              {/* Main Icon */}
                              <svg
                                className="relative w-10 h-10 text-primary/60 group-hover:text-primary group-hover:scale-110 transition-all duration-300 z-10"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                                />
                              </svg>
                              
                              {/* Shimmer Effect */}
                              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000 ease-out"></div>
                            </div>
                            
                            {/* Placeholder Glow */}
                            <div className="absolute inset-0 rounded-full bg-primary/10 scale-110 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-md"></div>
                          </div>
                        )}
                        
                        {/* Achievement Stars */}
                        <div className="absolute -top-2 -right-2 w-6 h-6 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <svg className="w-full h-full text-yellow-400 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                          </svg>
                        </div>
                      </div>
                    </div>
                    </div>

                    {/* Badge Content */}
                    <div className="relative p-6 bg-white dark:bg-gray-900">
                      <h3 className="font-bold text-xl text-black dark:text-white mb-3 truncate group-hover:text-primary dark:group-hover:text-primary transition-colors duration-300 dark:text-white">
                        {badge.name}
                      </h3>

                      <div className="space-y-3 mb-6">
                        {/* Badge Type Badge */}
                        <div className="flex items-center gap-2">
                          {badge.isAdminOnly ? (
                            <span className="inline-flex items-center gap-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-full text-xs font-medium">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                              </svg>
                              Admin Only
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2.5 py-1 rounded-full text-xs font-medium">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                              </svg>
                              Peer to Peer
                            </span>
                          )}
                        </div>
                        
                        {/* Expires Date in full width */}
                        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                          <div className="w-6 h-6 bg-purple-500/20 rounded-lg flex items-center justify-center mr-3 flex-shrink-0">
                            <svg
                              className="w-3 h-3 text-purple-500"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M8 7V3a2 2 0 012-2h4a2 2 0 012 2v4m0 0V7a2 2 0 012 2v9m0 0a2 2 0 01-2 2H8a2 2 0 01-2-2V9a2 2 0 012-2m0 0V7"
                              />
                            </svg>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-gray-900 dark:text-white text-sm">Expires On</p>
                            <p className="text-sm opacity-75 truncate">
                              {new Date(badge.expiryDate).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleEdit(badge)}
                          className="flex-1 bg-primary/10 hover:bg-primary text-primary hover:text-white py-3 px-4 rounded-xl text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 group/btn shadow-lg hover:shadow-xl min-w-0 dark:text-white"
                        >
                          <svg
                            className="w-4 h-4 group-hover/btn:rotate-12 transition-transform duration-300 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                          <span className="truncate">Edit</span>
                        </button>

                        <button
                          onClick={() => handleDeleteBadge(badge.id)}
                          className="flex-1 bg-red-100 hover:bg-red-600 text-red-600 hover:text-white py-3 px-4 rounded-xl text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 group/btn shadow-lg hover:shadow-xl min-w-0"
                        >
                          <svg
                            className="w-4 h-4 group-hover/btn:scale-110 transition-transform duration-300 flex-shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                          <span className="truncate">Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Showing <span className="font-medium text-gray-900 dark:text-white">{currentPage * pageSize + 1}</span> to{" "}
                    <span className="font-medium text-gray-900 dark:text-white">
                      {Math.min((currentPage + 1) * pageSize, totalElements)}
                    </span>{" "}
                    of <span className="font-medium text-gray-900 dark:text-white">{totalElements}</span> badges
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 0}
                      className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Previous
                    </button>

                    <div className="flex gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i).map((page) => {
                        // Show first page, last page, current page, and pages around current
                        if (
                          page === 0 ||
                          page === totalPages - 1 ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <button
                              key={page}
                              onClick={() => handlePageChange(page)}
                              className={`px-4 py-2 rounded-lg transition-all ${
                                page === currentPage
                                  ? "bg-primary text-white shadow-lg"
                                  : "border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                              }`}
                            >
                              {page + 1}
                            </button>
                          );
                        } else if (page === currentPage - 2 || page === currentPage + 2) {
                          return (
                            <span key={page} className="px-2 py-2 text-gray-500 dark:text-gray-400">
                              ...
                            </span>
                          );
                        }
                        return null;
                      })}
                    </div>

                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages - 1}
                      className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 z-999999 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between p-6 border-b border-stroke dark:border-gray-700">
                <h3 className="text-2xl font-bold text-black dark:text-white">
                  {editingBadge ? "Edit Badge" : "Create New Badge"}
                </h3>
                <button
                  onClick={() => {
                    setShowModal(false);
                    setEditingBadge(null);
                    resetForm();
                  }}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg p-2 transition-colors"
                >
                  <svg
                    className="w-6 h-6"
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
              </div>

              <form
                onSubmit={editingBadge ? handleUpdateBadge : handleCreateBadge}
                className="p-6 space-y-6"
              >
                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Badge Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter badge name"
                    className="w-full rounded-lg border border-stroke bg-transparent py-4 px-6 text-black outline-none transition focus:border-primary active:border-primary disabled:cursor-default disabled:bg-whiter dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Badge Type
                  </label>
                  <select
                    name="badgeType"
                    value={formData.badgeType}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-stroke bg-transparent py-4 px-6 text-black outline-none transition focus:border-primary active:border-primary disabled:cursor-default disabled:bg-whiter dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                    required
                  >
                    <option value="adminOnly" className="text-black dark:text-white bg-white dark:bg-gray-800">
                      Admin Only
                    </option>
                    <option value="peerToPeer" className="text-black dark:text-white bg-white dark:bg-gray-800">
                      Peer to Peer
                    </option>
                  </select>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Select who can award this badge
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    name="expiryDate"
                    value={formData.expiryDate}
                    onChange={handleInputChange}
                    className="w-full rounded-lg border border-stroke bg-transparent py-4 px-6 text-black outline-none transition focus:border-primary active:border-primary disabled:cursor-default disabled:bg-whiter dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black dark:text-white mb-2">
                    Badge Image
                  </label>
                  {currentImageUrl && (
                    <div className="mb-4">
                      <img
                        src={currentImageUrl}
                        alt="Current badge"
                        className="w-20 h-20 rounded-lg object-cover border border-gray-300 dark:border-gray-600"
                      />
                    </div>
                  )}

                  <div className="relative">
                    <input
                      type="file"
                      name="image"
                      accept="image/*"
                      onChange={handleInputChange}
                      className="w-full rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 py-8 px-4 text-center text-black dark:text-white outline-none transition-colors focus:border-primary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-primary file:text-white file:font-medium hover:file:bg-primary/90"
                      required={!editingBadge}
                    />
                    {editingBadge && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        Leave empty to keep the current image
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingBadge(null);
                      resetForm();
                    }}
                    disabled={apiLoading}
                    className="flex-1 rounded-lg border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 py-3 px-6 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={apiLoading}
                    className="flex-1 rounded-lg bg-primary py-3 px-6 text-white font-medium hover:bg-opacity-90 transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {apiLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Processing...
                      </>
                    ) : (
                      editingBadge ? "Update Badge" : "Create Badge"
                    )}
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
