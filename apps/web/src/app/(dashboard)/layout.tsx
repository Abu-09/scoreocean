'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { SideNav } from '@/components/layout/SideNav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, token } = useAuthStore();

  useEffect(() => {
    if (!token && !user) {
      router.replace('/login');
    }
  }, [token, user, router]);

  if (!user && !token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-ocean-950 to-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-ocean-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-ocean-950 to-slate-900 text-white flex">
      <SideNav />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
