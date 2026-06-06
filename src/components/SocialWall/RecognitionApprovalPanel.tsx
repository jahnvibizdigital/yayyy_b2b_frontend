"use client";

import React, { useEffect, useState } from "react";
import { getAllPosts, approveOrRejectPost, Post } from "@/lib/socialWallApi";
import {
  Loader2,
  Award,
  CheckCircle,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";

interface RecognitionApprovalPanelProps {
  isClientAdmin: boolean;
  onPostUpdated: () => void;
}

const PAGE_SIZE = 10;

const RecognitionApprovalPanel: React.FC<RecognitionApprovalPanelProps> = ({
  isClientAdmin,
  onPostUpdated,
}) => {
  const [pendingPosts, setPendingPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const currentUserId = parseInt(localStorage.getItem("userId") || "0");

  const fetchPendingPosts = async (pageNum = 0) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllPosts(pageNum, PAGE_SIZE);
      const pending = data.content.filter((post) => post.status === "PENDING");
      setPendingPosts(pending);
      setTotalPages(data.totalPages);
      setTotalElements(data.totalElements);
    } catch (err: any) {
      setError("Failed to load pending recognitions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isClientAdmin) {
      fetchPendingPosts(page);
    }
  }, [isClientAdmin, page]);

  const handleAction = async (postId: number, action: "APPROVE" | "REJECT") => {
    setActionLoading(postId);
    setActionError(null);
    try {
      await approveOrRejectPost(postId, action);
      await fetchPendingPosts(page);
      if (pendingPosts.length === 1 && page > 0) {
        setPage(page - 1);
      }
      onPostUpdated();
    } catch (err: any) {
      setActionError(err?.message || `Failed to ${action.toLowerCase()} post`);
    } finally {
      setActionLoading(null);
    }
  };

  if (!isClientAdmin) return null;

  const getPostTypeConfig = (type: string) => {
    const configs = {
      BADGE: { icon: "🏅", label: "Badge", color: "purple" },
      PEER: { icon: "🤝", label: "Peer", color: "indigo" },
      PROGRAM: { icon: "🎯", label: "Program", color: "blue" },
      CUSTOM: { icon: "✨", label: "Custom", color: "green" },
    };
    return configs[type as keyof typeof configs] || configs.BADGE;
  };

  return (
    <div className="relative rounded-2xl border border-blue-200 bg-white p-4 shadow-lg dark:border-blue-900/30 dark:bg-gray-900 sm:p-6">
      {/* Floating Error Message */}
      {actionError && (
        <div className="animate-slide-in-right fixed right-4 top-20 z-50 max-w-sm transform rounded-2xl border-2 border-red-400 bg-white p-4 text-red-800 shadow-2xl backdrop-blur-lg transition-all duration-500 dark:bg-gray-800 dark:text-red-200 sm:right-6">
          <div className="flex items-center space-x-3">
            <div className="h-3 w-3 animate-pulse rounded-full bg-red-500"></div>
            <span className="flex-1 text-sm font-semibold sm:text-base">{actionError}</span>
            <button
              onClick={() => setActionError(null)}
              className="ml-2 rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Clock className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white sm:text-lg">
              Pending Approvals
            </h3>
            <p className="text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
              {pendingPosts.length} recognition{pendingPosts.length !== 1 && "s"} awaiting review
            </p>
          </div>
        </div>
        {/* Refresh button - Commented for now but functionality retained */}
        {/* <button
          onClick={() => fetchPendingPosts(page)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700"
        >
          Refresh
        </button> */}
      </div>

      {/* Info Banner */}
      <div className="mb-4 flex items-start gap-2 rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
        <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-blue-600 dark:text-blue-400 sm:h-5 sm:w-5" />
        <p className="text-xs text-blue-800 dark:text-blue-200 sm:text-sm">
          <strong>Admin Note:</strong> You cannot approve or reject your own posts. Review each recognition carefully before taking action.
        </p>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center">
          <div className="text-center">
            <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Loading pending recognitions...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-50 p-4 text-center dark:bg-red-900/20">
          <p className="text-sm text-red-600 dark:text-red-400 sm:text-base">{error}</p>
        </div>
      ) : pendingPosts.length === 0 ? (
        <div className="rounded-lg bg-white p-6 text-center shadow-sm dark:bg-gray-800 sm:p-8">
          <CheckCircle className="mx-auto mb-2 h-10 w-10 text-green-600 sm:h-12 sm:w-12" />
          <p className="font-medium text-gray-900 dark:text-white">All caught up!</p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            No pending recognitions to review on this page
          </p>
          {page > 0 && (
            <button
              onClick={() => setPage(0)}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Go to First Page
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Posts List */}
          <div className="space-y-3 sm:space-y-4">
            {pendingPosts.map((post) => {
              const typeConfig = getPostTypeConfig(post.postType);
              const isOwnPost = post.creatorId === currentUserId;
              return (
                <div
                  key={post.id}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-3 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:p-4"
                >
                  {/* Mobile Layout - Stacked */}
                  <div className="flex flex-col gap-3 sm:hidden">
                    {/* Post Image */}
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt="Recognition"
                        className="h-32 w-full rounded-lg border border-gray-200 object-cover dark:border-gray-700"
                      />
                    )}
                    
                    {/* Post Content */}
                    <div>
                      <div className="mb-2">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="text-base">{typeConfig.icon}</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {typeConfig.label}
                          </span>
                          <span className="text-xs text-gray-400">ID: {post.id}</span>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {post.message}
                        </p>
                      </div>
                      
                      <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <span className="font-semibold">From:</span>
                          <span>{post.creatorName || "Unknown"}</span>
                          {isOwnPost && (
                            <span className="rounded bg-blue-100 px-1 py-0.5 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
                              You
                            </span>
                          )}
                        </div>
                        {post.recognizedUserName && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold">To:</span>
                            <span>{post.recognizedUserName}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <span className="font-semibold">Created:</span>
                          <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      
                      {isOwnPost && (
                        <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                          ⚠️ This is your post. Another admin must approve/reject it.
                        </p>
                      )}
                    </div>
                    
                    {/* Action Buttons - Full Width on Mobile */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAction(post.id, "APPROVE")}
                        disabled={actionLoading === post.id || isOwnPost}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-green-600 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                        title={isOwnPost ? "You cannot approve your own post" : "Approve this recognition"}
                      >
                        {actionLoading === post.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4" />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() => handleAction(post.id, "REJECT")}
                        disabled={actionLoading === post.id || isOwnPost}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        title={isOwnPost ? "You cannot reject your own post" : "Reject this recognition"}
                      >
                        {actionLoading === post.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        Reject
                      </button>
                    </div>
                  </div>

                  {/* Desktop/Tablet Layout - Horizontal */}
                  <div className="hidden sm:flex sm:items-start sm:gap-4">
                    {/* Post Image */}
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt="Recognition"
                        className="h-24 w-24 flex-shrink-0 rounded-lg border border-gray-200 object-cover dark:border-gray-700"
                      />
                    )}
                    
                    {/* Post Content */}
                    <div className="min-w-0 flex-1">
                      <div className="mb-2">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="text-lg">{typeConfig.icon}</span>
                          <span className="font-semibold text-gray-900 dark:text-white">
                            {typeConfig.label}
                          </span>
                          <span className="text-xs text-gray-400">ID: {post.id}</span>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {post.message}
                        </p>
                      </div>
                      
                      <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <div className="flex items-center gap-1">
                          <span className="font-semibold">From:</span>
                          <span>{post.creatorName || "Unknown"}</span>
                          {isOwnPost && (
                            <span className="rounded bg-blue-100 px-1 py-0.5 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
                              You
                            </span>
                          )}
                        </div>
                        {post.recognizedUserName && (
                          <div className="flex items-center gap-1">
                            <span className="font-semibold">To:</span>
                            <span>{post.recognizedUserName}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <span className="font-semibold">Created:</span>
                          <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      
                      {isOwnPost && (
                        <p className="mt-2 text-xs text-blue-600 dark:text-blue-400">
                          ⚠️ This is your post. Another admin must approve/reject it.
                        </p>
                      )}
                    </div>

                    {/* Action Buttons - Right Side on Desktop */}
                    <div className="flex flex-shrink-0 flex-col gap-2">
                      <button
                        onClick={() => handleAction(post.id, "APPROVE")}
                        disabled={actionLoading === post.id || isOwnPost}
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        title={isOwnPost ? "You cannot approve your own post" : "Approve this recognition"}
                      >
                        {actionLoading === post.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle className="h-3.5 w-3.5" />
                        )}
                        Approve
                      </button>
                      <button
                        onClick={() => handleAction(post.id, "REJECT")}
                        disabled={actionLoading === post.id || isOwnPost}
                        className="flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        title={isOwnPost ? "You cannot reject your own post" : "Reject this recognition"}
                      >
                        {actionLoading === post.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex flex-col gap-3 border-t border-gray-200 pt-4 dark:border-gray-700 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
                Page {page + 1} of {totalPages} • {totalElements} total posts
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 sm:flex-initial sm:text-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 sm:flex-initial sm:text-sm"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RecognitionApprovalPanel;