'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../providers/auth-provider';
import { useAuthHeader } from './use-auth-headers';

export const ADMIN_ME_ENDPOINT = '/api/admin/me';

const useAdminMe = () => {
  const session = useAuth();
  const authHeader = useAuthHeader();
  const [me, setMe] = useState({ isAdmin: false, canCreateHome: false });

  useEffect(() => {
    if (!session) return;
    const load = async () => {
      const res = await fetch(ADMIN_ME_ENDPOINT, {
        headers: await authHeader(),
      });
      if (!res.ok) return;
      const { isAdmin, canCreateHome } = await res.json();
      setMe({
        isAdmin: isAdmin === true,
        canCreateHome: canCreateHome === true,
      });
    };
    load();
  }, [session, authHeader]);

  return me;
};

export const useIsAppAdmin = () => useAdminMe().isAdmin;

// App admins, plus users holding an unused invite from an admin.
export const useCanCreateHome = () => useAdminMe().canCreateHome;
