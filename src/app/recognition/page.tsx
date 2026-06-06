"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Award, Plus, Star } from "lucide-react";
import CreatePostModal from "@/components/SocialWall/CreatePostModal";
import RecognitionApprovalPanel from "@/components/SocialWall/RecognitionApprovalPanel";
import PublicFeed from "@/components/SocialWall/PublicFeed";
import MyRecognitions from "@/components/SocialWall/MyRecognition";
import { getMyPreference } from "@/lib/socialWallApi";
import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";

export default function RecognitionPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isClientAdmin, setIsClientAdmin] = useState(false);
  const [recognitionEnabled, setRecognitionEnabled] = useState(true);
  const [refreshFeed, setRefreshFeed] = useState(0);

  // Role and preference check
  useEffect(() => {
    const roleRaw =
      localStorage.getItem("activeRole") || localStorage.getItem("role");
    let isAdmin = false;
    if (roleRaw) {
      try {
        const parsed = JSON.parse(roleRaw);
        if (Array.isArray(parsed)) {
          isAdmin = parsed.includes("CLIENT_ADMIN");
        } else if (typeof parsed === "string") {
          isAdmin = parsed === "CLIENT_ADMIN";
        }
      } catch {
        isAdmin = roleRaw.includes("CLIENT_ADMIN");
      }
    }
    setIsClientAdmin(isAdmin);
    getMyPreference()
      .then((pref) => setRecognitionEnabled(pref.enabled))
      .catch(() => setRecognitionEnabled(true));
  }, []);

  // Unified refresh handler
  const handleDataChanged = useCallback(() => {
    setRefreshFeed((prev) => prev + 1);
  }, []);

  return (
    <>
      <Breadcrumb pageName="Recognition" />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        {/* Sticky Header */}
        <header className="sticky top-0 z-20 w-full border-b border-blue-100 bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-3 shadow-sm dark:border-blue-900/30">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
                <Award className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">
                  Recognition Wall
                </h1>
                <p className="text-xs text-blue-100">
                  Celebrate achievements together
                </p>
              </div>
            </div>
            {recognitionEnabled && (
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="group flex items-center gap-2 rounded-lg bg-white px-5 py-2 font-semibold text-blue-600 shadow transition-all hover:scale-105 hover:shadow-lg"
              >
                <Plus className="h-5 w-5 transition-transform group-hover:rotate-90" />
                <span className="hidden sm:inline">Create Recognition</span>
              </button>
            )}
          </div>
        </header>

        {/* Disabled Banner */}
        {!recognitionEnabled && (
          <div className="mx-auto mt-6 max-w-7xl px-4">
            <div className="rounded-xl border-2 border-yellow-200 bg-yellow-50 p-4 text-center dark:border-yellow-900/30 dark:bg-yellow-900/20">
              <p className="flex items-center justify-center gap-2 text-yellow-800 dark:text-yellow-200">
                <Star className="h-5 w-5" />
                Recognition is currently disabled. Enable it in your profile settings
                to create posts.
              </p>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto mt-6 max-w-7xl px-4 pb-12">
          {/* Two Column Layout - My Recognition (Left) & Public Feed (Right) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 ">
            {/* Left Column - My Recognition Posts */}
            <div className="lg:col-span-4">
              <div className="h-[calc(100vh-180px)]">
                <MyRecognitions
                  refreshTrigger={refreshFeed}
                  onDataChanged={handleDataChanged}
                />
              </div>
            </div>

            {/* Right Column - Public Feed */}
            <div className="lg:col-span-8">
              <div className="h-[calc(100vh-180px)]">
                <PublicFeed
                  refreshTrigger={refreshFeed}
                  onDataChanged={handleDataChanged}
                />
              </div>
            </div>
          </div>

          {/* Approval Panel (Full Width Below) - Admin Only */}
          {isClientAdmin && (
            <div className="mt-8">
              <RecognitionApprovalPanel
                isClientAdmin={isClientAdmin}
                onPostUpdated={handleDataChanged}
              />
            </div>
          )}
        </main>

        {/* Create Post Modal */}
        <CreatePostModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onPostCreated={handleDataChanged}
        />
      </div>
    </>
  );
}