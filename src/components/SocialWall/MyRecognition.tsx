"use client";
import React, { useState, useEffect } from "react";
import { X, Edit, Loader2, Camera, Award } from "lucide-react";
import {
  getMyPendingRecognitions,
  updatePost,
  Post,
} from "@/lib/socialWallApi";

interface MyRecognitionsProps {
  refreshTrigger?: number;
  onDataChanged?: () => void;
}

const MyRecognitions: React.FC<MyRecognitionsProps> = ({
  refreshTrigger = 0,
  onDataChanged,
}) => {
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedPost, setExpandedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [editForm, setEditForm] = useState({
    message: "",
    image: undefined as File | undefined,
    currentImageUrl: "",
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editLoading, setEditLoading] = useState(false);

  const currentUserId = parseInt(localStorage.getItem("userId") || "0");

  const fetchMyPosts = async () => {
    setLoading(true);
    try {
      const data = await getMyPendingRecognitions();
      if (data && Array.isArray(data.content)) {
        // Filter only current user's posts
        const userPosts = data.content.filter(
          (p) => p.creatorId === currentUserId,
        );
        setMyPosts(userPosts);
      } else {
        setMyPosts([]);
      }
    } catch (err) {
      console.error("Failed to load my recognitions:", err);
      setMyPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPosts();
  }, [refreshTrigger]);

  const handleEditPost = (post: Post) => {
    setEditingPost(post);
    setEditForm({
      message: post.message,
      image: undefined,
      currentImageUrl: post.imageUrl || "",
    });
    setImagePreview(post.imageUrl || null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image size should be less than 5MB");
        return;
      }
      setEditForm({ ...editForm, image: file });
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setEditForm({ ...editForm, image: undefined, currentImageUrl: "" });
    setImagePreview(null);
  };

  const handleSaveEdit = async () => {
    if (!editingPost || !editForm.message.trim()) return;

    setEditLoading(true);
    try {
      await updatePost(editingPost.id, {
        message: editForm.message,
        image: editForm.image,
        postType: editingPost.postType,
      });
      setEditingPost(null);
      setExpandedPost(null);
      setImagePreview(null);
      fetchMyPosts();
      if (onDataChanged) onDataChanged();
    } catch (err: any) {
      alert(err?.message || "Failed to update post");
      console.error(err);
    } finally {
      setEditLoading(false);
    }
  };

  const getPostTypeConfig = (type: string) => {
    const configs = {
      BADGE: {
        emoji: "🏅",
        color: "text-yellow-600",
        bg: "bg-yellow-50 dark:bg-yellow-900/20",
      },
      PEER: {
        emoji: "🤝",
        color: "text-blue-600",
        bg: "bg-blue-50 dark:bg-blue-900/20",
      },
      PROGRAM: {
        emoji: "🎯",
        color: "text-green-600",
        bg: "bg-green-50 dark:bg-green-900/20",
      },
      CUSTOM: {
        emoji: "✨",
        color: "text-purple-600",
        bg: "bg-purple-50 dark:bg-purple-900/20",
      },
    };
    return configs[type as keyof typeof configs] || configs.BADGE;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20";
      case "APPROVED":
        return "text-green-600 bg-green-50 dark:bg-green-900/20";
      case "REJECTED":
        return "text-red-600 bg-red-50 dark:bg-red-900/20";
      default:
        return "text-gray-600 bg-gray-50 dark:bg-gray-900/20";
    }
  };

  if (loading) {
    return (
      <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex-shrink-0 border-b border-gray-200 p-4 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            My Pending Recognitions
          </h3>
        </div>
        <div className="flex flex-1 items-center justify-center p-8">
          <div className="text-center">
            <Loader2 className="mx-auto mb-2 h-8 w-8 animate-spin text-blue-600" />
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Loading pending recognitions...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {/* Header */}
        <div className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Award className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                My Pending Recognitions
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {myPosts.length} pending{" "}
                {myPosts.length === 1 ? "post" : "posts"} for admin approval
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {myPosts.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <div className="rounded-xl bg-gray-50 p-8 text-center dark:bg-gray-900">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-purple-100 to-purple-200 dark:from-purple-900/30 dark:to-purple-800/30">
                  <Award className="h-8 w-8 text-purple-400" />
                </div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  You have no pending recognitions for admin approval.
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Create a new recognition and it will appear here until
                  approved by an admin.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {myPosts.map((post) => {
                const typeConfig = getPostTypeConfig(post.postType);
                return (
                  <div
                    key={post.id}
                    onClick={() => setExpandedPost(post)}
                    className="cursor-pointer rounded-xl border border-gray-200 bg-gray-50 p-3 transition-all hover:scale-[1.02] hover:shadow-md dark:border-gray-700 dark:bg-gray-900"
                  >
                    {/* Header */}
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{typeConfig.emoji}</span>
                        <div className="min-w-0 flex-1">
                          {post.postType !== "CUSTOM" &&
                            post.recognizedUserName && (
                              <span className="block truncate font-semibold text-gray-800 dark:text-white">
                                {post.recognizedUserName}
                              </span>
                            )}
                          {post.postType === "CUSTOM" && (
                            <span className="block font-semibold text-gray-800 dark:text-white">
                              Custom Post
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="flex-shrink-0 text-xs text-gray-400">
                        {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {/* Message Preview */}
                    <div className="mb-2 line-clamp-2 text-sm text-gray-700 dark:text-gray-200">
                      {post.message}
                    </div>

                    {/* Image Preview */}
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt="Recognition"
                        className="mb-2 h-20 w-full rounded-lg object-cover"
                      />
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-medium ${getStatusColor(post.status)}`}
                      >
                        Pending Approval
                      </span>
                      <span
                        className={`text-xs font-medium ${typeConfig.color}`}
                      >
                        {post.postType}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Expanded Post Modal */}
      {expandedPost && !editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-800">
            {/* Close Button */}
            <button
              onClick={() => setExpandedPost(null)}
              className="absolute right-4 top-4 rounded-full bg-gray-100 p-2 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Pending Recognition Details
              </h2>
            </div>

            {/* Post Details */}
            <div className="space-y-4">
              {/* Recognized User - Only show for non-CUSTOM posts */}
              {expandedPost.postType !== "CUSTOM" &&
                expandedPost.recognizedUserName && (
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Recognized User
                    </label>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {expandedPost.recognizedUserName}
                    </p>
                  </div>
                )}

              {/* Message */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Message
                </label>
                <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-200">
                  {expandedPost.message}
                </p>
              </div>

              {/* Image */}
              {expandedPost.imageUrl && (
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Image
                  </label>
                  <img
                    src={expandedPost.imageUrl}
                    alt="Recognition"
                    className="mt-2 w-full rounded-lg"
                  />
                </div>
              )}

              {/* Type and Status */}
              <div className="flex gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Type
                  </label>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {expandedPost.postType}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Status
                  </label>
                  <p className="font-medium text-yellow-600">
                    Pending Approval
                  </p>
                </div>
              </div>

              {/* Created At */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Created At
                </label>
                <p className="text-gray-800 dark:text-gray-200">
                  {new Date(expandedPost.createdAt).toLocaleString()}
                </p>
              </div>

              {/* Engagement Stats */}
              {(expandedPost.likeCount || expandedPost.commentCount) && (
                <div className="flex gap-4">
                  {expandedPost.likeCount !== undefined && (
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Likes
                      </label>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {expandedPost.likeCount}
                      </p>
                    </div>
                  )}
                  {expandedPost.commentCount !== undefined && (
                    <div>
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Comments
                      </label>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {expandedPost.commentCount}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Edit Button - Only for PENDING posts */}
              {expandedPost.status === "PENDING" && (
                <button
                  onClick={() => handleEditPost(expandedPost)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700"
                >
                  <Edit className="h-4 w-4" />
                  Edit Pending Recognition
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-800">
            {/* Close Button */}
            <button
              onClick={() => {
                setEditingPost(null);
                setImagePreview(null);
              }}
              className="absolute right-4 top-4 rounded-full bg-gray-100 p-2 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Edit Pending Recognition
              </h2>
            </div>

            {/* Edit Form */}
            <div className="space-y-4">
              {/* Message */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Message *
                </label>
                <textarea
                  value={editForm.message}
                  onChange={(e) => {
                    if (e.target.value.length <= 200) {
                      setEditForm({ ...editForm, message: e.target.value });
                    }
                  }}
                  maxLength={200}
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  placeholder="Write your message..."
                />
                <p className="mt-1 text-right text-xs text-gray-500">
                  {editForm.message.length}/200
                </p>
              </div>

              {/* Image Upload */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Image (Optional)
                </label>
                {imagePreview ? (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="h-48 w-full rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="absolute right-2 top-2 rounded-full bg-red-500 p-2 text-white shadow-lg transition-all hover:bg-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <div className="mt-2 text-xs text-gray-500">
                      {editForm.image ? "New image selected" : "Current image"}
                    </div>
                  </div>
                ) : (
                  <label className="group flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 transition-all hover:border-blue-500 hover:bg-blue-50 dark:border-gray-700 dark:hover:bg-blue-900/20">
                    <Camera className="mb-2 h-8 w-8 text-gray-400 transition-colors group-hover:text-blue-600" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Click to upload image
                    </span>
                    <span className="mt-1 text-xs text-gray-400">
                      Max size: 5MB
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Info Note */}
              <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-900/20">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>Note:</strong> You can edit the message and image.
                  {editingPost.postType !== "CUSTOM" &&
                    " Recognized user and"}{" "}
                  Type cannot be changed.
                </p>
              </div>

              {/* Non-editable fields display */}
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      Type:
                    </span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {editingPost.postType}
                    </span>
                  </div>
                  {editingPost.postType !== "CUSTOM" &&
                    editingPost.recognizedUserName && (
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Recognized User:
                        </span>
                        <span className="text-sm font-semibold text-gray-900 dark:text-white">
                          {editingPost.recognizedUserName}
                        </span>
                      </div>
                    )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSaveEdit}
                  disabled={editLoading || !editForm.message.trim()}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {editLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
                <button
                  onClick={() => {
                    setEditingPost(null);
                    setImagePreview(null);
                  }}
                  disabled={editLoading}
                  className="flex-1 rounded-lg bg-gray-200 px-4 py-3 font-medium text-gray-700 hover:bg-gray-300 disabled:opacity-50 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MyRecognitions;
