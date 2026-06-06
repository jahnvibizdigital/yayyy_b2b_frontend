'use client';

import LoadingOverlay from '@/components/LoadingOverlay';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function ProgramsPage() {
  const router = useRouter();

  useEffect(() => {
    // For now, redirect to create page
    // Later, this can be a programs list/dashboard
    router.push('/programs/admin/create');
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center">
       <LoadingOverlay message="Redirecting to Programs..." />
    </div>
  );
}
