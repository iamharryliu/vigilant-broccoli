'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Popover } from '@vigilant-broccoli/react-lib';
import { Menu, Plus, User } from 'lucide-react';
import { SIDEBAR_TOGGLE_PROPS } from '@vigilant-broccoli/sidebar';
import { supabase } from '../../../libs/supabase';
import { useHome } from '../providers/home-provider';
import { useAuth } from '../providers/auth-provider';
import { useTopbarSlotNode } from '../providers/topbar-slot-provider';
import { CreateHomeDialog } from '../homes/components/CreateHomeDialog';
import { ROUTES } from '../../lib/routes';
import { useCanCreateHome, useIsAppAdmin } from '../hooks/use-is-app-admin';
import { useTranslation } from '../i18n';
import { getActivePageIcon } from './Sidebar';
import {
  Button,
  DropdownMenu,
  IconButton,
  Select,
  SignOutLabel,
  TeamAvatar,
  Text,
  UserAvatar,
} from '@vigilant-broccoli/react-lib';

const ACCEPT_INVITES_ENDPOINT = '/api/auth/accept-invites';
// Sentinel id in the home picker; selecting it opens the create dialog.
const ADD_HOME_ID = -1;

type PendingInvite = {
  id: string;
  home_id: number;
  invited_by_email: string | null;
};

type TopbarProps = {
  onMenuClick: () => void;
};

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { t } = useTranslation();
  const {
    homes,
    homesLoaded,
    selectedHomeId,
    setSelectedHomeId,
    refreshHomes,
  } = useHome();
  const session = useAuth();
  const isAppAdmin = useIsAppAdmin();
  const canCreateHome = useCanCreateHome();
  const setSlotNode = useTopbarSlotNode();
  const PageIcon = getActivePageIcon(usePathname());
  const [invites, setInvites] = useState<PendingInvite[]>([]);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [acceptFailedId, setAcceptFailedId] = useState<string | null>(null);
  const [createHomeOpen, setCreateHomeOpen] = useState(false);

  // An invited user with no home lands on the Create Home dialog.
  useEffect(() => {
    if (homesLoaded && homes.length === 0 && canCreateHome && !isAppAdmin)
      setCreateHomeOpen(true);
  }, [homesLoaded, homes.length, canCreateHome, isAppAdmin]);

  useEffect(() => {
    if (!session?.access_token) return;
    fetch(ACCEPT_INVITES_ENDPOINT, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setInvites(data);
      });
  }, [session?.access_token]);

  if (!session?.user.email) return null;
  const email = session.user.email;

  const acceptInvite = async (invite: PendingInvite) => {
    setAcceptingId(invite.id);
    setAcceptFailedId(null);
    const res = await fetch(ACCEPT_INVITES_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        homeId: invite.home_id,
        accessToken: session.access_token,
      }),
    }).catch(() => null);
    setAcceptingId(null);
    if (!res?.ok) {
      setAcceptFailedId(invite.id);
      return;
    }
    setInvites(prev => prev.filter(i => i.id !== invite.id));
    // The picker only lists homes the provider has loaded.
    await refreshHomes();
    setSelectedHomeId(invite.home_id);
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-20 flex h-[var(--topbar-h)] items-center gap-3 border-b border-gray-200 bg-white pl-6 pr-6 dark:border-gray-800 dark:bg-gray-950 md:pl-14 md:peer-hover:pl-48 transition-[padding] duration-200"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingRight: 'var(--panel-offset)',
        transition: 'padding-right 300ms ease-in-out',
      }}
    >
      <button
        type="button"
        aria-label={t('TOPBAR.OPEN_MENU')}
        onClick={onMenuClick}
        {...SIDEBAR_TOGGLE_PROPS}
        className="md:hidden shrink-0 cursor-pointer rounded-md p-1 text-gray-500 hover:bg-gray-50 hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
      >
        <Menu size={20} />
      </button>

      {PageIcon && (
        <span className="shrink-0 text-gray-500 dark:text-gray-400 md:hidden">
          <PageIcon size={20} />
        </span>
      )}

      <div
        ref={setSlotNode}
        className="hidden min-w-0 flex-1 items-center gap-2 overflow-x-auto md:flex"
      />

      <div className="ml-auto flex shrink-0 items-center gap-3">
        {invites.length > 0 && (
          <Popover.Root>
            <Popover.Trigger>
              <IconButton
                variant="ghost"
                className="relative after:absolute after:-right-0.5 after:-top-0.5 after:h-2 after:w-2 after:rounded-full after:bg-red-500 after:content-['']"
                icon="bell"
                aria-label={t(
                  invites.length === 1
                    ? 'TOPBAR.PENDING_INVITES_ONE'
                    : 'TOPBAR.PENDING_INVITES_OTHER',
                  { count: invites.length },
                )}
              />
            </Popover.Trigger>
            <Popover.Content align="end" style={{ width: 280 }}>
              <Text size="2" weight="medium" as="p" mb="2">
                {t('TOPBAR.PENDING_INVITES_TITLE')}
              </Text>
              <div className="flex flex-col gap-2">
                {invites.map(invite => (
                  <div
                    key={invite.id}
                    className="rounded border border-gray-200 px-3 py-2 dark:border-gray-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Text size="2" className="truncate">
                        {t('TOPBAR.INVITED_BY', {
                          email:
                            invite.invited_by_email ??
                            t('TOPBAR.UNKNOWN_INVITER'),
                        })}
                      </Text>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="cursor-pointer shrink-0"
                        onClick={() => acceptInvite(invite)}
                        disabled={acceptingId === invite.id}
                      >
                        {acceptingId === invite.id
                          ? t('TOPBAR.ACCEPTING')
                          : t('TOPBAR.ACCEPT')}
                      </Button>
                    </div>
                    {acceptFailedId === invite.id && (
                      <Text
                        size="1"
                        color="red"
                        as="p"
                        className="mt-1"
                        role="alert"
                      >
                        {t('TOPBAR.ACCEPT_FAILED')}
                      </Text>
                    )}
                  </div>
                ))}
              </div>
            </Popover.Content>
          </Popover.Root>
        )}
        {homes.length > 0 && (
          <Select
            value={homes.find(h => h.id === selectedHomeId)}
            onValueChange={home =>
              home.id === ADD_HOME_ID
                ? setCreateHomeOpen(true)
                : setSelectedHomeId(home.id)
            }
            options={
              canCreateHome
                ? [...homes, { id: ADD_HOME_ID, name: t('TOPBAR.ADD_HOME') }]
                : homes
            }
            optionIdentifier="id"
            optionDisplayKey="name"
            renderItem={home => (
              <span className="flex items-center gap-2">
                {home.id === ADD_HOME_ID ? (
                  <Plus size={20} />
                ) : (
                  <TeamAvatar
                    name={String(home.id)}
                    size="xsmall"
                    variant="marble"
                  />
                )}
                {home.name}
              </span>
            )}
          />
        )}

        {canCreateHome && (
          <CreateHomeDialog
            open={createHomeOpen}
            onOpenChange={setCreateHomeOpen}
          />
        )}

        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <button className="cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-400">
              <UserAvatar name={email} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end" size="1">
            <DropdownMenu.Item asChild>
              <Link
                href={ROUTES.USER_SETTINGS}
                className="flex items-center gap-2"
              >
                <User size={14} />
                {t('TOPBAR.ACCOUNT')}
              </Link>
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <DropdownMenu.Item
              className="flex cursor-pointer items-center gap-2"
              onClick={() => supabase.auth.signOut()}
            >
              <SignOutLabel iconSize={14} label={t('TOPBAR.SIGN_OUT')} />
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
