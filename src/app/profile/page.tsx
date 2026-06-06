"use client";

import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import Image from "next/image";

import { useState, useEffect } from "react";
import { fetchUserInfo } from "@/lib/usersApi";
import LoadingOverlay from "@/components/LoadingOverlay";
import { getMyPreference, updateMyPreference } from "@/lib/socialWallApi";

export default function Page() {
  const [data, setData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: "",
    department: "",
    profilePhoto: "/images/user/user-03.png",
    coverPhoto: "/images/cover/cover-01.png",
  });
  const [loading, setLoading] = useState(true);
  const [recognitionEnabled, setRecognitionEnabled] = useState(false);
  const [isTogglingPreference, setIsTogglingPreference] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userId = localStorage.getItem("userId");
        const accessToken = localStorage.getItem("accessToken");

        if (userId && accessToken) {
          const userData = await fetchUserInfo(accessToken);

          setData((prev) => ({
            ...prev,
            firstName: userData.firstName,
            lastName: userData.lastName,
            email: userData.email,
            phone: userData.phone,
            designation: userData.designation || "",
            department: userData.department || "",
          }));

          // Fetch recognition preference
          try {
            const preference = await getMyPreference();
            setRecognitionEnabled(preference.enabled);
          } catch (error) {
            console.error("Failed to fetch recognition preference:", error);
          }
        }
      } catch (error) {
        console.error("Failed to fetch user data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const handleToggleRecognition = async () => {
    setIsTogglingPreference(true);
    try {
      const newStatus = !recognitionEnabled;
      await updateMyPreference(newStatus);
      setRecognitionEnabled(newStatus);
      setMessage({
        type: "success",
        text: `Social recognition ${newStatus ? "enabled" : "disabled"} successfully!`,
      });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      console.error("Failed to update preference:", error);
      setMessage({
        type: "error",
        text: error.message || "Failed to update preference",
      });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setIsTogglingPreference(false);
    }
  };

  if (loading) {
    return <LoadingOverlay />;
  }

  return (
    <div className="mx-auto w-full max-w-[970px] space-y-6">
      <Breadcrumb pageName="Profile" />

      {/* Floating Message */}
      {message && (
        <div
          className={`animate-slide-in-right fixed right-6 top-20 z-50 transform rounded-2xl border-2 p-4 shadow-2xl backdrop-blur-lg transition-all duration-500 ${
            message.type === "success"
              ? "border-emerald-400 bg-white text-emerald-800 dark:bg-gray-800 dark:text-emerald-200"
              : "border-red-400 bg-white text-red-800 dark:bg-gray-800 dark:text-red-200"
          }`}
        >
          <div className="flex items-center space-x-3">
            <div
              className={`h-3 w-3 rounded-full ${message.type === "success" ? "bg-emerald-500" : "bg-red-500"} animate-pulse`}
            ></div>
            <span className="font-semibold">{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              className="ml-4 rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-dark dark:shadow-2xl">
        {/* Cover Photo Section */}
        <div className="relative z-20 h-48 bg-gradient-to-br from-primary to-blue-600 md:h-72">
          <Image
            src={data?.coverPhoto}
            alt="profile cover"
            className="h-full w-full rounded-t-2xl object-cover object-center opacity-90"
            width={970}
            height={288}
            style={{
              width: "auto",
              height: "auto",
            }}
          />
        </div>
        <div className="px-4 pb-6 text-center lg:pb-8 xl:pb-11.5">
          <div className="relative z-30 mx-auto -mt-22 h-30 w-full max-w-30 rounded-full bg-white/20 p-1 backdrop-blur sm:h-44 sm:max-w-[176px] sm:p-3">
            <div className="relative drop-shadow-2">
              {data?.profilePhoto &&
              data.profilePhoto !== "/images/user/user-03.png" ? (
                <>
                  <Image
                    src={data?.profilePhoto}
                    width={160}
                    height={160}
                    className="overflow-hidden rounded-full"
                    alt="profile"
                  />
                </>
              ) : (
                <>
                  <div className="flex h-30 w-30 items-center justify-center rounded-full bg-primary text-2xl font-bold text-white sm:h-40 sm:w-40 sm:text-4xl">
                    {data?.firstName?.charAt(0)?.toUpperCase()}{" "}
                    {data?.lastName?.charAt(0)?.toUpperCase()}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* User Info */}
          <div className="mt-6 space-y-3">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
                {data?.firstName} {data?.lastName}
              </h1>
              <p className="mt-1 text-lg font-medium text-primary">
                {data?.designation}
              </p>
              <p className="mt-1 flex items-center justify-center gap-1 text-sm text-gray-600 dark:text-gray-400">
                <svg
                  className="h-4 w-4"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4z"
                    clipRule="evenodd"
                  />
                </svg>
                {data?.department}
              </p>
            </div>
          </div>

          {/* About Section */}
          <div className="mx-auto mt-8 max-w-2xl">
            <div className="rounded-xl bg-gray-50 p-6 text-left dark:bg-gray-800">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-gray-900 dark:text-white">
                <svg
                  className="h-5 w-5 text-primary"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
                About Me
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm dark:bg-gray-700">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                    <svg
                      className="h-4 w-4 text-blue-600 dark:text-blue-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                      <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      Email
                    </p>
                    <p className="text-sm text-gray-900 dark:text-white">
                      {data?.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm dark:bg-gray-700">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                    <svg
                      className="h-4 w-4 text-green-600 dark:text-green-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      Phone
                    </p>
                    <p className="text-sm text-gray-900 dark:text-white">
                      {data?.phone}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm dark:bg-gray-700 sm:col-span-2">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900">
                    <svg
                      className="h-4 w-4 text-purple-600 dark:text-purple-400"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      Department
                    </p>
                    <p className="text-sm text-gray-900 dark:text-white">
                      {data?.department}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recognition Preference Section */}
            <div className="mt-6 rounded-xl bg-gradient-to-br from-purple-50 to-indigo-50 p-6 text-left dark:from-purple-900/20 dark:to-indigo-900/20">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold text-gray-900 dark:text-white">
                <span className="text-2xl">🏆</span>
                Recognition Preferences
              </h2>
              
              <div className="flex items-center justify-between rounded-lg bg-white p-4 shadow-sm dark:bg-gray-700">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/50 dark:to-indigo-900/50">
                    <span className="text-2xl">🎉</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                      Social Recognition Wall
                    </h3>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {recognitionEnabled
                        ? "You can receive recognition posts from your team"
                        : "You won't receive recognition posts on the wall"}
                    </p>
                  </div>
                </div>

                {/* Toggle Switch */}
                <button
                  onClick={handleToggleRecognition}
                  disabled={isTogglingPreference}
                  className={`relative inline-flex h-8 w-14 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                    recognitionEnabled
                      ? "bg-gradient-to-r from-purple-500 to-indigo-600"
                      : "bg-gray-300 dark:bg-gray-600"
                  }`}
                >
                  <span className="sr-only">Toggle recognition</span>
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-lg transition-transform duration-300 ${
                      recognitionEnabled ? "translate-x-7" : "translate-x-1"
                    }`}
                  >
                    {isTogglingPreference && (
                      <svg
                        className="h-6 w-6 animate-spin text-indigo-600"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    )}
                  </span>
                </button>
              </div>

              {/* Info Card */}
              <div className="mt-4 rounded-lg border-l-4 border-indigo-500 bg-white p-4 dark:bg-gray-700">
                <div className="flex items-start gap-3">
                  <span className="text-xl">💡</span>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      About Recognition Wall
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      When enabled, your colleagues can publicly recognize your achievements and contributions on the recognition wall. You'll receive notifications for new recognitions.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}