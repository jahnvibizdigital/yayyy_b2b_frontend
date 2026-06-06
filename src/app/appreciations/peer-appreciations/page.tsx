"use client";
import { useState, useEffect } from "react";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { API_BASE_URL } from "@/config/api";
import { fetchBadges, Badge } from "@/lib/badgesApi";

interface FormData {
  recipientIds: string[];
  badgeId: string;
  points: number;
  message: string;
}

interface Peer {
  id: string;
  fullName: string;
  email: string;
}

interface UserBadge {
  id: number;
  name: string;
  image?: string;
  tenantId: number;
  expiryDate?: string;
  createdAt: string;
}

export default function Page() {
  const [formData, setFormData] = useState<FormData>({
    recipientIds: [],
    badgeId: "",
    points: 0,
    message: ""
  });
  const [peers, setPeers] = useState<Peer[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loadingPeers, setLoadingPeers] = useState(true);
  const [loadingBadges, setLoadingBadges] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState("");
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [loadingUserBadges, setLoadingUserBadges] = useState(false);

  useEffect(() => {
    fetchPeers();
    fetchBadgesData();
    fetchUserBadges();
  }, []);

  const fetchPeers = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/api/v1/users/peers`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setPeers(data);
      }
    } catch (error) {
      console.error('Error fetching peers:', error);
    } finally {
      setLoadingPeers(false);
    }
  };

  const fetchBadgesData = async () => {
    try {
      const data = await fetchBadges();
      const peerToPeerBadges = data.content.filter((badge: Badge) => badge.isPeerToPeer === true);
      setBadges(peerToPeerBadges);
    } catch (error) {
      console.error('Error fetching badges:', error);
    } finally {
      setLoadingBadges(false);
    }
  };

  const fetchUserBadges = async () => {
    try {
      setLoadingUserBadges(true);
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/api/v1/badges/user-badge`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (response.ok) {
        const data = await response.json();
        setUserBadges(data);
      }
    } catch (error) {
      console.error('Error fetching user badges:', error);
    } finally {
      setLoadingUserBadges(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'points' ? (value === '' ? 0 : parseInt(value) || 0) : value
    }));
  };

  const handlePeerSelection = (peerId: string) => {
    setFormData(prev => ({
      ...prev,
      recipientIds: prev.recipientIds.includes(peerId)
        ? prev.recipientIds.filter(id => id !== peerId)
        : [...prev.recipientIds, peerId]
    }));
  };

  const toCapitalCase = (text: string) => {
    return text
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const filteredPeers = peers.filter(peer =>
    peer.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    setErrorMessage('');

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`${API_BASE_URL}/api/v1/peer-appreciations`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipientIds: formData.recipientIds.map(id => parseInt(id)),
          badgeId: parseInt(formData.badgeId),
          points: formData.points,
          message: formData.message
        }),
      });

      if (response.ok) {
        setSubmitStatus('success');
        setFormData({ recipientIds: [], badgeId: "", points: 0, message: "" });
      } else {
        const errorData = await response.json();
        setSubmitStatus('error');
        if (errorData.error === 'INSUFFICIENT_BALANCE') {
          setErrorMessage(`Insufficient balance in your wallet. You need ${formData.points} points but don't have enough available.`);
        } else if (errorData.message) {
          setErrorMessage(errorData.message);
        } else {
          setErrorMessage(`Error ${response.status}: Failed to send appreciation. Please try again.`);
        }
      }
    } catch (error) {
      setSubmitStatus('error');
      setErrorMessage('Network error. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Breadcrumb pageName="Peer Appreciation" />

      <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
        <div className="lg:col-span-2">
          <div className="rounded-xl border border-stroke shadow-xl dark:border-strokedark dark:bg-boxdark overflow-hidden transform transition-all duration-300 hover:shadow-2xl dark:hover:shadow-2xl dark:hover:shadow-primary/10">
            <div className="border-b border-stroke bg-gradient-to-r from-primary/5 to-blue-50 py-6 px-8 dark:border-strokedark dark:from-primary/10 dark:to-primary/5 dark:bg-meta-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <svg className="h-6 w-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-black dark:text-white">
                  Send Peer Appreciation
                </h3>
              </div>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-6 dark:bg-boxdark">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="group">
                  <label className="mb-3 block text-sm font-medium text-black dark:text-white">
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                      </svg>
                      Select Badge
                      <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      name="badgeId"
                      value={formData.badgeId}
                      onChange={handleInputChange}
                      required
                      disabled={loadingBadges}
                      className="w-full rounded-lg border-2 border-stroke py-4 px-6 pr-12 text-black outline-none transition-all duration-300 focus:border-primary focus:ring-4 focus:ring-primary/20 group-hover:border-primary/50 dark:border-form-strokedark dark:bg-boxdark dark:text-white dark:focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loadingBadges ? (
                        <option value="" className="text-black dark:bg-boxdark dark:text-white">Loading badges...</option>
                      ) : (
                        <>
                          <option value="" className="text-black dark:bg-boxdark dark:text-white">🏅 Select a badge</option>
                          {badges.map((badge) => (
                            <option key={badge.id} value={badge.id} className="text-black dark:bg-boxdark dark:text-white">
                              {badge.name}
                            </option>
                          ))}
                        </>
                      )}
                    </select>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-6">
                      {loadingBadges ? (
                        <svg className="animate-spin h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                        </svg>
                      )}
                    </div>
                  </div>
                  {badges.length === 0 && !loadingBadges && (
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                      No badges available at the moment.
                    </p>
                  )}
                </div>

                <div className="group">
                  <label className="mb-3 block text-sm font-medium text-black dark:text-white">
                    <span className="flex items-center gap-2">
                    ⭐
                      Points to Award
                      <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      name="points"
                      value={formData.points === 0 ? '' : formData.points}
                      onChange={handleInputChange}
                      required
                      min="1"
                      placeholder="Enter points (e.g., 20)"
                      className="w-full rounded-lg border-2 border-stroke py-4 px-6 pr-16 text-black outline-none transition-all duration-300 focus:border-primary focus:ring-4 focus:ring-primary/20 group-hover:border-primary/50 dark:border-form-strokedark dark:bg-boxdark dark:text-white dark:focus:border-primary dark:placeholder:text-gray-400"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-6 text-gray-400">
                      <span className="text-sm font-medium">pts</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="group">
                  <label className="mb-3 block text-sm font-medium text-black dark:text-white">
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                      Select Peers
                      <span className="text-red-500">*</span>
                      {formData.recipientIds.length > 0 && (
                        <span className="ml-2 inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          {formData.recipientIds.length} selected
                        </span>
                      )}
                    </span>
                  </label>
                  
                  {loadingPeers ? (
                    <div className="flex items-center justify-center py-8 text-gray-500 dark:text-gray-400">
                      <svg className="animate-spin h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Loading peers...
                    </div>
                  ) : peers.length === 0 ? (
                    <p className="py-4 text-sm text-gray-500 dark:text-gray-400">
                      No peers available at the moment.
                    </p>
                  ) : (
                    <div className="rounded-lg border-2 border-stroke dark:border-form-strokedark">
                      <div className="p-4 border-b border-stroke dark:border-form-strokedark bg-gray-50 dark:bg-gray-800/50">
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                          </div>
                          <input
                            type="text"
                            placeholder="Search peers by name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm text-black placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all duration-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder:text-gray-400 dark:focus:border-primary"
                          />
                          {searchTerm && (
                            <button
                              type="button"
                              onClick={() => setSearchTerm("")}
                              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="max-h-64 overflow-y-auto p-4 space-y-3">
                        {filteredPeers.length === 0 ? (
                          <div className="text-center py-6 text-gray-500 dark:text-gray-400">
                            <svg className="h-12 w-12 mx-auto mb-2 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <p className="text-sm">
                              {searchTerm ? `No peers found matching "${searchTerm}"` : 'No peers available'}
                            </p>
                            {searchTerm && (
                              <button
                                type="button"
                                onClick={() => setSearchTerm("")}
                                className="mt-2 text-xs text-primary hover:text-primary/80 underline"
                              >
                                Clear search
                              </button>
                            )}
                          </div>
                        ) : (
                          <>
                            {searchTerm && (
                              <div className="pb-2 mb-3 border-b border-gray-200 dark:border-gray-700">
                                <p className="text-xs text-gray-600 dark:text-gray-400">
                                  Showing {filteredPeers.length} of {peers.length} peers
                                </p>
                              </div>
                            )}
                            {filteredPeers.map((peer) => (
                              <label
                                key={peer.id}
                                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-800 ${
                                  formData.recipientIds.includes(peer.id)
                                    ? 'bg-primary/5 border border-primary/20 dark:bg-primary/10'
                                    : 'bg-gray-50 dark:bg-gray-800 border border-transparent'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={formData.recipientIds.includes(peer.id)}
                                  onChange={() => handlePeerSelection(peer.id)}
                                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary dark:border-gray-600 dark:bg-gray-700"
                                />
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300 flex-shrink-0">
                                    {peer.fullName.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-black dark:text-white truncate">
                                      {toCapitalCase(peer.fullName)}
                                    </div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                      {peer.email}
                                    </div>
                                  </div>
                                </div>
                                {formData.recipientIds.includes(peer.id) && (
                                  <svg className="h-4 w-4 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </label>
                            ))}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="group">
                  <label className="mb-3 block text-sm font-medium text-black dark:text-white">
                    <span className="flex items-center gap-2">
                      <svg className="h-3 w-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Your Appreciation Message
                      <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <div className="relative mb-6">
                    <textarea
                      rows={8}
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      required
                      placeholder="Share what makes this person special... Be specific about their impact! ✨"
                      className="w-full rounded-lg border-2 border-stroke py-4 px-6 text-black outline-none transition-all duration-300 focus:border-primary focus:ring-4 focus:ring-primary/20 group-hover:border-primary/50 dark:border-form-strokedark dark:bg-boxdark dark:text-white dark:focus:border-primary dark:placeholder:text-gray-400 resize-none"
                    ></textarea>
                    <div className="absolute bottom-4 right-4 text-xs text-gray-400 dark:text-gray-500">
                      {formData.message.length} characters
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isSubmitting || loadingPeers || loadingBadges || formData.recipientIds.length === 0 || !formData.badgeId || formData.points === 0}
                    className="group relative w-full overflow-hidden rounded-lg bg-gradient-to-r from-primary to-blue-600 p-4 font-semibold text-white shadow-lg transition-all duration-300 hover:from-primary/90 hover:to-blue-600/90 hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <div className="flex items-center justify-center gap-2">
                      {isSubmitting ? (
                        <>
                          <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Sending your appreciation...
                        </>
                      ) : (
                        <>
                          <svg className="h-5 w-5 transition-transform group-hover:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                          </svg>
                          Send Appreciation ({formData.points} pts) to {formData.recipientIds.length || 0} Peer{formData.recipientIds.length !== 1 ? 's' : ''} 💌
                        </>
                      )}
                    </div>
                    <div className="absolute inset-0 /20 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                  </button>
                </div>
              </div>

              {/* Status Messages */}
              {submitStatus === 'success' && (
                <div className="animate-pulse rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 p-6 border-l-4 border-green-500 dark:from-green-900/30 dark:to-emerald-900/30 dark:bg-meta-3 dark:border-green-400">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-800/50">
                      <svg className="h-5 w-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-800 dark:text-green-300">Success! 🎉</h4>
                      <p className="text-green-700 dark:text-green-400">
                        Your appreciation has been sent successfully!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {submitStatus === 'error' && (
                <div className="animate-pulse rounded-lg bg-gradient-to-r from-red-50 to-pink-50 p-6 border-l-4 border-red-500 dark:from-red-900/30 dark:to-pink-900/30 dark:bg-meta-1 dark:border-red-400">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-800/50">
                      <svg className="h-5 w-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-semibold text-red-800 dark:text-red-300">Oops! Something went wrong</h4>
                      <p className="text-red-700 dark:text-red-400">
                        {errorMessage || 'Failed to send appreciation. Please try again.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-xl border border-stroke shadow-xl dark:border-strokedark dark:bg-boxdark overflow-hidden">
            <div className="border-b border-stroke bg-gradient-to-r from-yellow-50 to-orange-50 py-6 px-8 dark:border-strokedark dark:from-yellow-900/20 dark:to-orange-900/20 dark:bg-meta-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900/50">
                  <svg className="h-6 w-6 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                    My Earned Badges 🏅
                  </h3>
                  {userBadges.length > 0 && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      You've earned {userBadges.length} badge{userBadges.length !== 1 ? 's' : ''}
                    </p>
                  )}
                </div>
                {userBadges.length > 0 && (
                  <div className="inline-flex items-center gap-2 bg-yellow-100 dark:bg-yellow-900/50 px-4 py-2 rounded-full">
                    <svg className="h-4 w-4 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                      Total: {userBadges.length}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-8 dark:bg-boxdark">
              {loadingUserBadges ? (
                <div className="flex items-center justify-center py-12">
                  <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
                    <svg className="animate-spin h-6 w-6" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Loading your badges...
                  </div>
                </div>
              ) : userBadges.length === 0 ? (
                <div className="text-center py-12">
                  <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700">
                    <svg className="h-8 w-8 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No badges yet!</h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Keep participating in programs to earn your first badge.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {userBadges.map((userBadge) => (
                    <div
                      key={userBadge.id}
                      className="group bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-xl p-4 hover:shadow-lg transition-all duration-200 hover:scale-105"
                    >
                      <div className="flex flex-col items-center text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900/50 group-hover:bg-yellow-200 dark:group-hover:bg-yellow-800/70 transition-colors overflow-hidden mb-3">
                          {userBadge.image ? (
                            <img 
                              src={userBadge.image} 
                              alt={userBadge.name}
                              className="h-full w-full rounded-full object-cover"
                            />
                          ) : (
                            <svg className="h-8 w-8 text-yellow-600 dark:text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                            </svg>
                          )}
                        </div>
                        <h4 className="font-semibold text-gray-900 dark:text-white text-sm mb-2">
                          {userBadge.name}
                        </h4>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                          Earned: {new Date(userBadge.createdAt).toLocaleDateString()}
                        </div>
                        {userBadge.expiryDate && (
                          <div className="text-xs text-orange-600 dark:text-orange-400">
                            Expires: {userBadge.expiryDate}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
