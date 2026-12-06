'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, Users } from 'lucide-react';
import {
  Badge,
  TABS_VARIANT,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TeamAvatar,
  Text,
  UserAvatar,
} from '@vigilant-broccoli/react-lib';
import { useAuth } from '../providers/auth-provider';
import { useAuthHeader } from '../hooks/use-auth-headers';
import { useRememberedTab } from '../hooks/use-remembered-tab';
import { ROUTES } from '../../lib/routes';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import { SimpleListSkeleton } from '../components/SimpleListSkeleton';

const ADMIN_ME_ENDPOINT = '/api/admin/me';
const ADMIN_OVERVIEW_ENDPOINT = '/api/admin/overview';

const ADMIN_TAB = { HOMES: 'homes', USERS: 'users' } as const;
const ADMIN_TABS = [ADMIN_TAB.HOMES, ADMIN_TAB.USERS] as const;

type AdminHome = {
  id: string | number;
  name: string;
  created_at: string;
  memberCount: number;
};

type AdminUser = {
  id: string;
  email: string;
  displayName: string;
  created_at: string;
  last_sign_in_at: string | null;
  isAppAdmin: boolean;
};

type AdminOverview = {
  homeCount: number;
  userCount: number;
  homes: AdminHome[];
  users: AdminUser[];
};

const STATUS = {
  LOADING: 'loading',
  ADMIN: 'admin',
  DENIED: 'denied',
} as const;

const formatDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Never';

export default function AdminPage() {
  usePageTitle(PAGE_TITLES.ADMIN);
  const session = useAuth();
  const router = useRouter();
  const authHeader = useAuthHeader();
  const [activeTab, setActiveTab] = useRememberedTab(
    'admin:active-tab',
    ADMIN_TABS,
  );
  const [status, setStatus] = useState<(typeof STATUS)[keyof typeof STATUS]>(
    STATUS.LOADING,
  );
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  useEffect(() => {
    if (!session) return;
    const load = async () => {
      const meRes = await fetch(ADMIN_ME_ENDPOINT, {
        headers: await authHeader(),
      });
      const { isAdmin } = meRes.ok ? await meRes.json() : { isAdmin: false };
      if (!isAdmin) return setStatus(STATUS.DENIED);
      const overviewRes = await fetch(ADMIN_OVERVIEW_ENDPOINT, {
        headers: await authHeader(),
      });
      if (!overviewRes.ok) return setStatus(STATUS.DENIED);
      setOverview(await overviewRes.json());
      setStatus(STATUS.ADMIN);
    };
    load();
  }, [session, authHeader]);

  useEffect(() => {
    if (status === STATUS.DENIED) router.replace(ROUTES.HOME);
  }, [status, router]);

  if (status !== STATUS.ADMIN || !overview) return <SimpleListSkeleton />;

  return (
    <div className="flex flex-col gap-6 p-6">
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        variant={TABS_VARIANT.UNDERLINE}
      >
        <TabsList>
          <TabsTrigger value={ADMIN_TAB.HOMES} className="gap-2">
            <Home size={16} />
            Homes ({overview.homeCount})
          </TabsTrigger>
          <TabsTrigger value={ADMIN_TAB.USERS} className="gap-2">
            <Users size={16} />
            Users ({overview.userCount})
          </TabsTrigger>
        </TabsList>
        <TabsContent value={ADMIN_TAB.HOMES} className="mt-3">
          <div className="space-y-1">
            {overview.homes.map(home => (
              <div
                key={home.id}
                className="flex w-full flex-wrap items-center gap-2 p-2 sm:flex-nowrap"
              >
                <TeamAvatar
                  name={String(home.id)}
                  size="xsmall"
                  variant="marble"
                />
                <Text size="2" className="min-w-0 flex-1 truncate">
                  {home.name}
                </Text>
                <Badge variant="soft" color="gray" size="1">
                  {home.memberCount}{' '}
                  {home.memberCount === 1 ? 'member' : 'members'}
                </Badge>
                <Text size="1" color="gray" className="shrink-0">
                  Created {formatDate(home.created_at)}
                </Text>
              </div>
            ))}
          </div>
        </TabsContent>
        <TabsContent value={ADMIN_TAB.USERS} className="mt-3">
          <div className="space-y-1">
            {overview.users.map(user => (
              <div
                key={user.id}
                className="flex w-full flex-wrap items-center gap-2 p-2 sm:flex-nowrap"
              >
                <UserAvatar name={user.email} />
                <Text size="2" className="min-w-0 flex-1 truncate">
                  {user.displayName
                    ? `${user.displayName} · ${user.email}`
                    : user.email}
                </Text>
                {user.isAppAdmin && (
                  <Badge variant="soft" color="blue" size="1">
                    Admin
                  </Badge>
                )}
                <Text size="1" color="gray" className="shrink-0">
                  Last seen {formatDate(user.last_sign_in_at)}
                </Text>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
