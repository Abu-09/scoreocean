'use client';

import { useAuthStore } from '@/store/auth-store';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Redirect to the player's own profile page
export default function MyProfilePage() {
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (user?.id) {
      router.replace(`/profile/${user.id}`);
    }
  }, [user, router]);

  return (
    <div className="p-6 flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-ocean-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
