"use client";
import React, { useEffect, useState } from "react";
import {
  getPublicFeed,
  getMyApprovedRecognitions,
  Post,
} from "@/lib/socialWallApi";
import {
  Loader2,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ThumbsUp,
  MessageCircle,
  Trash2,
  Maximize2,
  X,
} from "lucide-react";

interface PublicFeedProps {
  refreshTrigger?: number;
  onDataChanged?: () => void;
}

const PublicFeed: React.FC<PublicFeedProps> = ({
  refreshTrigger = 0,
  onDataChanged,
}) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMyPosts, setShowMyPosts] = useState(false);

  const currentUserId = parseInt(localStorage.getItem("userId") || "0");

  const fetchFeed = async () => {
    setLoading(true);
    setError(null);
    try {
      let data;
      if (showMyPosts) {
        const res = await getMyApprovedRecognitions(0, 20);
        data = { content: res.content };
      } else {
        data = await getPublicFeed();
      }
      if (data && Array.isArray(data.content)) {
        setPosts(data.content);
        setCurrentIndex(0);
      } else {
        setPosts([]);
      }
    } catch (err) {
      setError("Failed to load recognition feed");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger, showMyPosts]);

  const handlePostUpdated = () => {
    fetchFeed();
    if (onDataChanged) onDataChanged();
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(posts.length - 1, prev + 1));
  };

  const currentPost = posts[currentIndex];

  const handleLike = async (postId: number, liked: boolean) => {
    try {
      const { toggleLike } = await import("@/lib/socialWallApi");
      await toggleLike(postId);
      setPosts((prevPosts) =>
        prevPosts.map((p, idx) =>
          idx === currentIndex
            ? {
                ...p,
                likedByMe: !liked,
                likeCount: liked
                  ? (p.likeCount ?? 0) - 1
                  : (p.likeCount ?? 0) + 1,
              }
            : p,
        ),
      );
    } catch (error) {
      console.error("Failed to toggle like:", error);
    }
  };

  const handleCommentCountChange = (delta: number) => {
    setPosts((prevPosts) =>
      prevPosts.map((p, idx) =>
        idx === currentIndex
          ? { ...p, commentCount: (p.commentCount ?? 0) + delta }
          : p,
      ),
    );
  };

  if (loading && posts.length === 0) {
    return (
      <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex-shrink-0 border-b border-gray-200 p-4 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Public Recognition Feed
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Loading...
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="text-center">
            <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-blue-600" />
            <p className="text-gray-600 dark:text-gray-400">
              Loading recognitions...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex-shrink-0 border-b border-gray-200 p-4 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Public Recognition Feed
          </h2>
        </div>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="rounded-xl bg-red-50 p-8 text-center dark:bg-red-900/20">
            <p className="text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={() => fetchFeed()}
              className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-blue-200 bg-white shadow-lg dark:border-blue-900/30 dark:bg-gray-900">
      {/* Header */}
      <div className="flex flex-shrink-0 items-center justify-between border-b border-blue-100 p-4 dark:border-blue-900/30">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {showMyPosts ? "My Approved Posts" : "Public Recognition Feed"}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {posts.length} {posts.length === 1 ? "post" : "posts"}
            </p>
          </div>
        </div>
        {/* Toggle Button */}
        <button
          onClick={() => setShowMyPosts((v) => !v)}
          className="ml-auto rounded-full border border-blue-200 bg-white px-4 py-1.5 text-sm font-semibold text-blue-600 shadow-sm transition hover:bg-blue-50 dark:border-blue-700 dark:bg-gray-800 dark:text-blue-300 dark:hover:bg-blue-900/30"
        >
          {showMyPosts ? "Show All Posts" : "Show My Posts"}
        </button>
      </div>

      {/* Carousel Content Area */}
      <div className="relative flex-1 overflow-hidden">
        {posts.length === 0 ? (
          <div className="flex h-full items-center justify-center p-6">
            <div className="rounded-xl bg-blue-50 p-12 text-center dark:bg-blue-900/20">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900/30 dark:to-blue-800/30">
                <Sparkles className="h-10 w-10 text-blue-400" />
              </div>
              <h3 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">
                No recognitions yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Be the first to recognize someone's amazing work!
              </p>
            </div>
          </div>
        ) : (
          <div className="h-full overflow-y-auto p-4">
            {/* Current Post */}
            <div className="mx-auto max-w-3xl">
              {currentPost && (
                <RecognitionCard
                  key={currentPost.id}
                  post={currentPost}
                  onLike={() =>
                    handleLike(currentPost.id, currentPost.likedByMe ?? false)
                  }
                  onCommentCountChange={handleCommentCountChange}
                  onPostUpdated={handlePostUpdated}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Navigation and Pagination */}
      {posts.length > 0 && (
        <div className="flex-shrink-0 border-t border-blue-100 bg-blue-50/50 p-4 dark:border-blue-900/30 dark:bg-blue-900/10">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            {/* Previous Button */}
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className={`flex items-center gap-2 rounded-full p-2 font-semibold transition-all ${
                currentIndex === 0
                  ? "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600"
                  : "bg-blue-600 text-white shadow-md hover:bg-blue-700 hover:shadow-lg dark:bg-blue-700 dark:hover:bg-blue-600"
              }`}
              aria-label="Previous post"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            {/* Center: Pagination Info and Dots */}
            <div className="flex flex-1 flex-col items-center gap-2">
              {/* Page Counter */}
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {currentIndex + 1} of {posts.length}
              </span>

              {/* Dot Indicators */}
              <div className="flex items-center gap-1.5">
                {posts.slice(0, 10).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={`h-2 rounded-full transition-all ${
                      currentIndex === index
                        ? "w-8 bg-blue-600 dark:bg-blue-500"
                        : "w-2 bg-blue-300 hover:bg-blue-500 dark:bg-blue-700 dark:hover:bg-blue-500"
                    }`}
                    aria-label={`Go to post ${index + 1}`}
                  />
                ))}
                {posts.length > 10 && (
                  <span className="ml-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                    +{posts.length - 10}
                  </span>
                )}
              </div>
            </div>

            {/* Next Button */}
            <button
              onClick={handleNext}
              disabled={currentIndex === posts.length - 1}
              className={`flex items-center gap-2 rounded-full p-2 font-semibold transition-all ${
                currentIndex === posts.length - 1
                  ? "cursor-not-allowed bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-600"
                  : "bg-blue-600 text-white shadow-md hover:bg-blue-700 hover:shadow-lg dark:bg-blue-700 dark:hover:bg-blue-600"
              }`}
              aria-label="Next post"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Recognition Card Component
interface RecognitionCardProps {
  post: Post;
  onLike: () => void;
  onCommentCountChange: (delta: number) => void;
  onPostUpdated?: () => void;
}

const RecognitionCard: React.FC<RecognitionCardProps> = ({
  post,
  onLike,
  onCommentCountChange,
  onPostUpdated,
}) => {
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentCount, setCommentCount] = useState(post.commentCount || 0);
  const [imageExpanded, setImageExpanded] = useState(false);

  const currentUserId = parseInt(localStorage.getItem("userId") || "0");

  useEffect(() => {
    if (showComments) {
      loadComments();
    }
  }, [showComments]);

  const loadComments = async () => {
    setCommentsLoading(true);
    try {
      const { getComments } = await import("@/lib/socialWallApi");
      const fetchedComments = await getComments(post.id);
      setComments(fetchedComments);
      setCommentCount(fetchedComments.length);
    } catch (error) {
      console.error("Failed to load comments:", error);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;

    setIsSubmittingComment(true);
    try {
      const { addComment } = await import("@/lib/socialWallApi");
      const newComment = await addComment(post.id, commentText);
      setComments([newComment, ...comments]);
      setCommentCount((prev) => prev + 1);
      onCommentCountChange(1); // update parent
      setCommentText("");
    } catch (error: any) {
      alert(error?.message || "Failed to add comment");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm("Delete this comment?")) return;

    try {
      const { deleteComment } = await import("@/lib/socialWallApi");
      await deleteComment(commentId);
      setComments(comments.filter((c) => c.id !== commentId));
      setCommentCount((prev) => Math.max(0, prev - 1));
      onCommentCountChange(-1); // update parent
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  const getPostTypeConfig = (type: string) => {
    const configs = {
      BADGE: {
        icon: "🏅",
        label: "Badge",
        bgColor: "bg-blue-600",
      },
      PEER: {
        icon: "🤝",
        label: "Peer",
        bgColor: "bg-blue-500",
      },
      PROGRAM: {
        icon: "🎯",
        label: "Program",
        bgColor: "bg-blue-400",
      },
      CUSTOM: {
        icon: "✨",
        label: "Custom",
        bgColor: "bg-blue-700",
      },
    };
    return configs[type as keyof typeof configs] || configs.BADGE;
  };

  const typeConfig = getPostTypeConfig(post.postType);
  const isOwnPost = post.creatorId === currentUserId;

  return (
    <>
      <div
        className={`flex flex-col rounded-2xl border-2 border-blue-200 bg-white shadow-lg dark:border-blue-700 dark:bg-gray-800`}
      >
        {/* Compact Header */}
        <div
          className={`relative shrink-0 ${typeConfig.bgColor} rounded-t-2xl px-6 py-4`}
        >
          <div className="flex items-center justify-between gap-4">
            {/* Left: Post Type */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/30 backdrop-blur-sm">
                <span className="text-xl">{typeConfig.icon}</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {typeConfig.label}
                </p>
                <p className="text-xs text-white/80">
                  {new Date(post.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            {isOwnPost && (
              <div className="top-4">
                <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white shadow-md">
                  Your Post
                </span>
              </div>
            )}
            {/* Right: Users */}
            <div className="flex items-center gap-3">
              {/* Creator */}
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <p className="text-xs text-white/80">From</p>
                  <p className="text-sm font-semibold text-white">
                    {post.creatorName || "Unknown"}
                  </p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-blue-700">
                  {post.creatorName?.charAt(0) || "U"}
                </div>
              </div>

              {/* Recognized User */}
              {post.postType !== "CUSTOM" && post.recognizedUserName && (
                <>
                  <div className="h-8 w-px bg-white/30"></div>
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-sm font-bold text-blue-700">
                      {post.recognizedUserName?.charAt(0) || "R"}
                    </div>
                    <div>
                      <p className="text-xs text-white/80">To</p>
                      <p className="text-sm font-semibold text-white">
                        {post.recognizedUserName}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Content - Optimized Layout */}
        <div className="p-6">
          {/* Message Text - Always Visible */}
          <div className="mb-4">
            <p className="whitespace-pre-wrap text-base leading-relaxed text-gray-700 dark:text-gray-300">
              {post.message}
            </p>
          </div>

          {/* Image - Compact with Expand Option */}
          {post.imageUrl && (
            <div className="mb-4">
              <div className="group relative overflow-hidden rounded-xl border border-blue-100 dark:border-blue-900/30">
                <img
                  src={post.imageUrl}
                  alt="Recognition"
                  className="h-48 w-full cursor-pointer object-cover transition-transform duration-300 group-hover:scale-105"
                  onClick={() => setImageExpanded(true)}
                />
                <button
                  onClick={() => setImageExpanded(true)}
                  className="absolute bottom-2 right-2 rounded-lg bg-black/50 p-2 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100"
                  aria-label="Expand image"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Engagement Bar */}
          <div className="mb-4 flex items-center justify-between gap-3 border-t border-blue-100 pt-4 dark:border-blue-900/30">
            <button
              onClick={onLike}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 font-semibold transition-all ${
                post.likedByMe
                  ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/10 dark:text-blue-300"
              }`}
            >
              <ThumbsUp
                className={`h-5 w-5 ${post.likedByMe ? "fill-current" : ""}`}
              />
              <span>{post.likeCount}</span>
            </button>
            <button
              onClick={() => setShowComments(!showComments)}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 font-semibold transition-all ${
                showComments
                  ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30"
                  : "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/10 dark:text-blue-300"
              }`}
            >
              <MessageCircle className="h-5 w-5" />
              <span>{commentCount}</span>
            </button>
          </div>

          {/* Comments Section */}
          {showComments && (
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 dark:border-blue-900/30 dark:bg-blue-900/20">
              {/* Add Comment */}
              <div className="mb-3 flex gap-2">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                  {post.creatorName?.charAt(0) || "U"}
                </div>
                <div className="flex-1">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => {
                      if (e.target.value.length <= 100) {
                        setCommentText(e.target.value);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleAddComment();
                      }
                    }}
                    maxLength={100}
                    placeholder="Write a comment..."
                    className="w-full rounded-full border-2 border-blue-200 bg-white px-4 py-1.5 text-sm outline-none focus:border-blue-500 dark:border-blue-700 dark:bg-blue-950 dark:text-white"
                  />
                  <div className="mt-1 flex items-center justify-between px-2">
                    <span className="text-xs text-gray-500">
                      {commentText.length}/100
                    </span>
                    {commentText.trim() && (
                      <button
                        onClick={handleAddComment}
                        disabled={isSubmittingComment}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50"
                      >
                        {isSubmittingComment ? "Posting..." : "Post"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Comments List */}
              <div className="max-h-60 space-y-2 overflow-y-auto overflow-x-hidden pr-2">
                {commentsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                  </div>
                ) : comments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-500">
                    No comments yet. Be the first to comment!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div key={comment.id} className="flex gap-2">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-200 text-xs font-bold text-blue-700 dark:bg-blue-800 dark:text-blue-200">
                        {comment.createdBy?.name?.charAt(0) || "U"}
                      </div>
                      <div className="flex-1 rounded-lg bg-white p-2.5 dark:bg-blue-950">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {comment.createdBy?.name || "Unknown"}
                          </span>
                          {comment.createdBy?.id === currentUserId && (
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              className="text-gray-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap break-words break-all text-sm text-gray-700 dark:text-gray-300">
                          {comment.comment}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image Expansion Modal */}
      {imageExpanded && post.imageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setImageExpanded(false)}
        >
          <button
            onClick={() => setImageExpanded(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white backdrop-blur-sm hover:bg-white/20"
            aria-label="Close"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={post.imageUrl}
            alt="Recognition (expanded)"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
};

export default PublicFeed;
