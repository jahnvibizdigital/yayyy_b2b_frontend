"use client";
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Sidebar } from "@/components/Layouts/sidebar";
import { Header } from "@/components/Layouts/header";

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading } = useAuth();
  
  // Routes that should not show sidebar/header
  const authRoutes = ['/login', '/set-new-pin', '/tenant/verify', '/setup-pin', '/pin-reset'];
  const isAuthRoute = authRoutes.some(route => pathname?.startsWith(route));
  
  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!loading && !isAuthenticated && !isAuthRoute) {
      router.push('/login');
    }
  }, [loading, isAuthenticated, isAuthRoute, router]);
  
  // Show loading state
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  // Show auth routes without layout
  if (isAuthRoute) {
    return <>{children}</>;
  }
  
  // Don't render anything for unauthenticated users (they'll be redirected)
  if (!isAuthenticated) {
    return null;
  }

  // Show main layout for authenticated users
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="w-full bg-gray-2 dark:bg-[#020d1a]">
        <Header />
        <main className="isolate mx-auto w-full max-w-screen-2xl overflow-hidden p-4 md:p-6 2xl:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
