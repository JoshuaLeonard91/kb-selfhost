'use client';

/**
 * Dashboard Context — shared auth state for dashboard pages.
 */

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { useEffect } from 'react';

interface DashboardUser {
  username: string;
  avatar: string | null;
}

interface DashboardContextType {
  user: DashboardUser | null;
  isLoading: boolean;
}

const DashboardContext = createContext<DashboardContextType>({
  user: null,
  isLoading: true,
});

export function useDashboard() {
  return useContext(DashboardContext);
}

export function DashboardProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user: authUser, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && !authUser) {
      router.push('/signup');
    }
  }, [authLoading, authUser, router]);

  const user: DashboardUser | null = authUser
    ? { username: authUser.displayName || 'User', avatar: authUser.avatarUrl || null }
    : null;

  const value = useMemo(() => ({ user, isLoading: authLoading }), [user, authLoading]);

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}
