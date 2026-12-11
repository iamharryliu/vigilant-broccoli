'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Home, Mail, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Input,
  SPINNER_SIZE,
  Spinner,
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

const ADMIN_ME_ENDPOINT = '/api/admin/me';
const ADMIN_OVERVIEW_ENDPOINT = '/api/admin/overview';
const ADMIN_INVITES_ENDPOINT = '/api/admin/invites';

const ADMIN_TAB = {
  HOMES: 'homes',
  USERS: 'users',
  INVITES: 'invites',
} as const;
const ADMIN_TABS = [
  ADMIN_TAB.HOMES,
  ADMIN_TAB.USERS,
  ADMIN_TAB.INVITES,
] as const;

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

type HomeInvite = {
  id: number;
  email: string;
  created_at: string;
  used_at: string | null;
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
  const [invites, setInvites] = useState<HomeInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [sending, setSending] = useState(false);

  const loadInvites = useCallback(async () => {
    const res = await fetch(ADMIN_INVITES_ENDPOINT, {
      headers: await authHeader(),
    });
    if (res.ok) setInvites(await res.json());
  }, [authHeader]);

  const sendInvite = async () => {
    setSending(true);
    setInviteError('');
    const res = await fetch(ADMIN_INVITES_ENDPOINT, {
      method: 'POST',
      headers: { ...(await authHeader()), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: inviteEmail }),
    });
    if (res.ok) setInviteEmail('');
    else setInviteError((await res.json()).error ?? 'Could not send invite');
    setSending(false);
    await loadInvites();
  };

  const revokeInvite = async (inviteId: number) => {
    await fetch(ADMIN_INVITES_ENDPOINT, {
      method: 'DELETE',
      headers: { ...(await authHeader()), 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteId }),
    });
    await loadInvites();
  };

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
      await loadInvites();
      setStatus(STATUS.ADMIN);
    };
    load();
  }, [session, authHeader, loadInvites]);

  useEffect(() => {
    if (status === STATUS.DENIED) router.replace(ROUTES.HOME);
  }, [status, router]);

  if (status !== STATUS.ADMIN || !overview)
    return <Spinner centered size={SPINNER_SIZE.LG} />;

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
          <TabsTrigger value={ADMIN_TAB.INVITES} className="gap-2">
            <Mail size={16} />
            Invites ({invites.length})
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
        <TabsContent value={ADMIN_TAB.INVITES} className="mt-3 space-y-3">
          <Text size="2" color="gray" as="p">
            Emails a one-time invite. The recipient signs in, gets the Create
            Home dialog and owns the home they create.
          </Text>
          <div className="flex gap-2">
            <Input
              type="email"
              value={inviteEmail}
              placeholder="name@example.com"
              onChange={e => setInviteEmail(e.target.value)}
            />
            <Button
              disabled={!inviteEmail.trim() || sending}
              onClick={sendInvite}
            >
              {sending ? 'Sending…' : 'Send invite'}
            </Button>
          </div>
          {inviteError && (
            <Text size="2" color="red" as="p">
              {inviteError}
            </Text>
          )}
          <div className="space-y-1">
            {invites.map(invite => (
              <div
                key={invite.id}
                className="flex w-full flex-wrap items-center gap-2 p-2 sm:flex-nowrap"
              >
                <UserAvatar name={invite.email} />
                <Text size="2" className="min-w-0 flex-1 truncate">
                  {invite.email}
                </Text>
                <Badge
                  variant="soft"
                  color={invite.used_at ? 'green' : 'gray'}
                  size="1"
                >
                  {invite.used_at ? 'Home created' : 'Pending'}
                </Badge>
                <Text size="1" color="gray" className="shrink-0">
                  Sent {formatDate(invite.created_at)}
                </Text>
                {!invite.used_at && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => revokeInvite(invite.id)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
