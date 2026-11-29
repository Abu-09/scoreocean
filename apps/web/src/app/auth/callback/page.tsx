'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { api } from '@/lib/api';

function CallbackHandler() {
  const router = useRouter();
  const params = useSearchParams();
  const setUser = useAuthStore(s => s.setUser);

  useEffect(() => {
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      router.replace(`/login?error=${error}`);
      return;
    }

    if (token) {
      localStorage.setItem('token', token);
      // Fetch user info
      api.get('/auth/me').then(res => {
        setUser(res.data.data);
        router.replace('/dashboard');
      }).catch(() => {
        router.replace('/login?error=callback');
      });
    } else {
      router.replace('/login');
    }
  }, [params, router, setUser]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-ocean-950 to-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-ocean-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/60 text-sm">Signing you in...</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return <Suspense fallback={<div className="min-h-screen bg-slate-900" />}><CallbackHandler /></Suspense>;
}
