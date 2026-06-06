"use client";

import React, { useState, useEffect } from "react";
import { X, Camera, Loader2, Award, Users, Target, Sparkles } from "lucide-react";
import { getOptedInActiveUsers, createPost } from "@/lib/socialWallApi";

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPostCreated: () => void;
}

interface OptedInUser {
  id: string | number;
  name: string;
  email: string;
}

const CreatePostModal: React.FC<CreatePostModalProps> = ({
  isOpen,
  onClose,
  onPostCreated,
}) => {
  const [formData, setFormData] = useState({
    recognizedUserId: "",
    postType: "BADGE" as "BADGE" | "PEER" | "PROGRAM" | "CUSTOM",
    message: "",
    image: undefined as File | undefined,
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [users, setUsers] = useState<OptedInUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (isOpen && formData.postType !== "CUSTOM") {
      setUsersLoading(true);
      getOptedInActiveUsers()
        .then((data) => {
          setUsers(
            data.map((u: any) => ({
              id: u.id,
              name: u.name || u.fullName || u.displayName || "",
              email: u.email || "",
            })),
          );
        })
        .catch(() => setError("Failed to load users"))
        .finally(() => setUsersLoading(false));
    }
  }, [isOpen, formData.postType]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size should be less than 5MB");
        return;
      }
      setFormData({ ...formData, image: file });
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setFormData({ ...formData, image: undefined });
    setImagePreview(null);
  };

  const handleSubmit = async () => {
    setError(null);
    
    // For CUSTOM type, recognizedUserId is not required
    if (formData.postType !== "CUSTOM" && !formData.recognizedUserId) {
      setError("Please select a user to recognize");
      return;
    }
    
    if (!formData.message.trim()) {
      setError("Please enter a message");
      return;
    }

    setIsSubmitting(true);
    try {
      await createPost(formData);
      setFormData({
        recognizedUserId: "",
        postType: "BADGE",
        message: "",
        image: undefined,
      });
      setImagePreview(null);
      onPostCreated();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to create recognition");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const recognitionTypes = [
    {
      type: "BADGE" as const,
      icon: Award,
      label: "Badge",
      description: "Award a badge",
      color: "purple",
    },
    {
      type: "PEER" as const,
      icon: Users,
      label: "Peer",
      description: "Peer recognition",
      color: "red",
    },
    {
      type: "PROGRAM" as const,
      icon: Target,
      label: "Program",
      description: "Program achievement",
      color: "blue",
    },
    {
      type: "CUSTOM" as const,
      icon: Sparkles,
      label: "General",
      description: "Personal post",
      color: "emerald",
    },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-800">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-white px-6 py-4 dark:border-gray-700 dark:bg-gray-800">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {formData.postType === "CUSTOM" ? "Create Post" : "Create Recognition"}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-6 p-6">
          {/* Error Message */}
          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-800 dark:bg-red-900/20 dark:text-red-200">
              {error}
            </div>
          )}

          {/* Recognition Type Selection */}
          <div>
            <label className="mb-3 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              {formData.postType === "CUSTOM" ? "Post Type *" : "Recognition Type *"}
            </label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {recognitionTypes.map(
                ({ type, icon: Icon, label, description, color }) => {
                  const isSelected = formData.postType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setFormData({ 
                          ...formData, 
                          postType: type,
                          // Clear recognizedUserId when switching to CUSTOM
                          recognizedUserId: type === "CUSTOM" ? "" : formData.recognizedUserId
                        });
                      }}
                      className={`group relative overflow-hidden rounded-xl border-2 p-4 text-left transition-all ${isSelected ? `border-${color}-600 bg-${color}-50 dark:bg-${color}-900/30 ring-2 ring-${color}-400` : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"} `}
                    >
                      <Icon
                        className={`mb-2 h-6 w-6 ${isSelected ? `text-${color}-600` : "text-gray-400"}`}
                      />
                      <div
                        className={`font-semibold ${isSelected ? `text-${color}-700 dark:text-${color}-200` : "text-gray-900 dark:text-white"}`}
                      >
                        {label}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {description}
                      </div>
                      {isSelected && (
                        <span
                          className={`absolute right-3 top-3 h-3 w-3 rounded-full bg-${color}-500 ring-2 ring-white dark:ring-gray-800`}
                        />
                      )}
                    </button>
                  );
                },
              )}
            </div>
          </div>

          {/* User Selection - Only show when NOT CUSTOM type */}
          {formData.postType !== "CUSTOM" && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Recognize User *
              </label>
              {usersLoading ? (
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading users...
                </div>
              ) : (
                <>
                  <select
                    value={formData.recognizedUserId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recognizedUserId: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">Select a user</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name} {user.email && `(${user.email})`}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {users.length} user{users.length !== 1 && "s"} available
                  </p>
                </>
              )}
            </div>
          )}

          {/* Message */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Your Message *
            </label>
            <textarea
              value={formData.message}
              onChange={(e) => {
                if (e.target.value.length <= 200) {
                  setFormData({ ...formData, message: e.target.value });
                }
              }}
              maxLength={200}
              placeholder={
                formData.postType === "CUSTOM"
                  ? "Share your thoughts, updates, or achievements..."
                  : "Share why you're recognizing this person and what they did amazing..."
              }
              rows={4}
              className="w-full resize-none rounded-xl border-2 border-gray-200 px-4 py-3 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            <div className="mt-1 flex items-center justify-between">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {formData.postType === "CUSTOM" 
                  ? "Share what's on your mind"
                  : "Be specific and genuine in your recognition"}
              </p>
              <p
                className={`text-xs font-medium ${
                  formData.message.length >= 190
                    ? "text-red-600"
                    : "text-gray-500"
                }`}
              >
                {formData.message.length}/200
              </p>
            </div>
          </div>

          {/* Image Upload */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Add Image (Optional)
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
              </div>
            ) : (
              <label className="group flex h-32 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 transition-all hover:border-indigo-500 hover:bg-indigo-50 dark:border-gray-700 dark:hover:bg-indigo-900/20">
                <Camera className="mb-2 h-8 w-8 text-gray-400 transition-colors group-hover:text-indigo-600" />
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
        </div>

        {/* Footer */}
        <div className="flex gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4 dark:border-gray-700 dark:bg-gray-900">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border-2 border-gray-300 px-6 py-3 font-semibold text-gray-700 transition-all hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="flex flex-1 transform items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 font-semibold text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl disabled:scale-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                {formData.postType === "CUSTOM" ? (
                  <Sparkles className="h-5 w-5" />
                ) : (
                  <Award className="h-5 w-5" />
                )}
                {formData.postType === "CUSTOM" ? "Create Post" : "Create Recognition"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreatePostModal;