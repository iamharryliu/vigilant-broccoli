'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../providers/auth-provider';
import { useAuthHeader } from './use-auth-headers';

export const ADMIN_ME_ENDPOINT = '/api/admin/me';

export const useIsAppAdmin = () => {
  const session = useAuth();
  const authHeader = useAuthHeader();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!session) return;
    const load = async () => {
      const res = await fetch(ADMIN_ME_ENDPOINT, {
        headers: await authHeader(),
      });
      setIsAdmin(res.ok && (await res.json()).isAdmin === true);
    };
    load();
  }, [session, authHeader]);

  return isAdmin;
};
