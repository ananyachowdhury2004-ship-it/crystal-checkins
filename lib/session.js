'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const KEY = 'cg_user';

export const saveSession = (u) => localStorage.setItem(KEY, JSON.stringify(u));
export const clearSession = () => localStorage.removeItem(KEY);

// Returns the logged-in user, or redirects to the login page.
export function useSession(requiredRole) {
  const [user, setUser] = useState(null);
  const router = useRouter();
  useEffect(() => {
    let u = null;
    try { u = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (!u || (requiredRole && u.role !== requiredRole)) {
      router.replace('/');
      return;
    }
    setUser(u);
  }, [requiredRole, router]);
  return user;
}
