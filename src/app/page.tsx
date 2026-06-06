"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../contexts/AuthContext";
import LoadingOverlay from "@/components/LoadingOverlay";

export default function HomePage() {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [isClientAdmin, setIsClientAdmin] = useState(false);
  const [isManager, setIsManager] = useState(false);

  useEffect(() => {
    // Get active role from localStorage
    const activeRole = localStorage.getItem("activeRole");
    // Sanitize the role value - remove quotes and trim whitespace
    const sanitizedRole = activeRole?.replace(/^"|"$/g, "").trim();

    setIsClientAdmin(sanitizedRole === "CLIENT_ADMIN");
    setIsManager(sanitizedRole === "MANAGER");
  }, []);

  useEffect(() => {
    if (!loading) {
      if (isAuthenticated) {
        // Redirect based on active user role
        if (isClientAdmin) {
          router.replace("/dashboard");
        } else if (isManager) {
          router.replace("/managers-dashboard");
        } else {
          router.replace("/users-dashboard");
        }
      } else {
        router.replace("/login");
      }
    }
  }, [isAuthenticated, loading, isClientAdmin, isManager, router]);

  // Show loading while checking auth status
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingOverlay />
      </div>
    );
  }

  return null;
}
