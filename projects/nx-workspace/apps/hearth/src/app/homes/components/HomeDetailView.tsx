'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../../../libs/supabase';
import { useAuth } from '../../providers/auth-provider';
import { useHome } from '../../providers/home-provider';
import { HTTP_METHOD, HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import { Text } from '@vigilant-broccoli/react-lib';
import { EMAIL_PATTERN, normalizeEmail } from '../../../lib/email';
import { useTranslation } from '../../i18n';
import {
  HOME_ROLE,
  HomeMember,
  HomeRole,
  MEMBER_STATUS,
  MemberOrigin,
  MemberStatus,
} from '../../../lib/types';
import { JOIN_REQUESTS_ENDPOINT } from '../../../lib/invite-links';
import { useJsonAuthHeaders } from '../../hooks/use-auth-headers';
import { HomeDetailSkeleton } from './HomeDetailSkeleton';
import { HomeForm, SaveStatus } from './HomeForm';
import { MemberList } from './MemberList';
import { InviteLinkControls } from './InviteLinkControls';

export const HOME_SECTION = { GENERAL: 'general', MEMBERS: 'members' } as const;

type HomeSection = (typeof HOME_SECTION)[keyof typeof HOME_SECTION];

type Props = {
  homeId: string;
  // Omit to render every section.
  section?: HomeSection;
};

const SAVE_DEBOUNCE_MS = 700;
const SAVED_VISIBLE_MS = 1500;

type MemberRow = {
  id: string;
  email: string;
  status?: string;
  origin?: string;
  role?: string;
  created_at?: string;
};

const toHomeMember = (m: MemberRow): HomeMember => ({
  id: m.id,
  email: m.email,
  status: (m.status ?? MEMBER_STATUS.ACCEPTED) as MemberStatus,
  origin: m.origin as MemberOrigin | undefined,
  role: (m.role ?? HOME_ROLE.MEMBER) as HomeRole,
  createdAt: m.created_at ?? '',
});

const isJoined = (m: HomeMember) =>
  m.role === HOME_ROLE.OWNER || m.status === MEMBER_STATUS.ACCEPTED;

export const HomeDetailView = ({ homeId, section }: Props) => {
  const session = useAuth();
  const { t } = useTranslation();
  const { refreshHomes } = useHome();
  const jsonHeaders = useJsonAuthHeaders();
  // Outcomes with no row or dialog left to show them, e.g. a failed removal.
  const [notice, setNotice] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [members, setMembers] = useState<HomeMember[]>([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const dirtyRef = useRef(false);

  useEffect(() => {
    supabase
      .from('homes')
      .select('*')
      .eq('id', homeId)
      .single()
      .then(({ data }) => {
        if (!data) return;
        setName(data.name);
        setDescription(data.description ?? '');
        setIsOwner(data.user_id === session?.user.id);
        setLoaded(true);
      });
  }, [homeId, session?.user.id]);

  useEffect(() => {
    if (!loaded || !dirtyRef.current || !name.trim()) return;
    setStatus('saving');
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/homes/${homeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          accessToken: session?.access_token,
        }),
      }).catch(() => null);
      // Stays dirty, so the next keystroke retries the save.
      if (!res?.ok) {
        setStatus('error');
        return;
      }
      setStatus('saved');
      // The topbar home picker shows the name from the provider.
      refreshHomes();
      setTimeout(() => setStatus('idle'), SAVED_VISIBLE_MS);
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [name, description, loaded, homeId, session?.access_token, refreshHomes]);

  useEffect(() => {
    if (!session?.access_token) return;
    fetch(`/api/homes/${homeId}/members`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then((data: unknown) => {
        if (Array.isArray(data)) {
          const mapped = data.map(toHomeMember);
          setMembers(mapped);
          const currentMember = mapped.find(
            m => m.email === session?.user.email,
          );
          setIsAdmin(currentMember?.role === HOME_ROLE.ADMIN);
        }
        setMembersLoaded(true);
      });
  }, [homeId, session?.access_token, session?.user.email]);

  const handleNameChange = (v: string) => {
    dirtyRef.current = true;
    setName(v);
  };

  const handleDescriptionChange = (v: string) => {
    dirtyRef.current = true;
    setDescription(v);
  };

  // Throws a message for the invite form to show; the dialog stays open.
  const inviteMember = async (member: HomeMember): Promise<HomeMember> => {
    setNotice(null);
    const email = normalizeEmail(member.email);
    if (!EMAIL_PATTERN.test(email)) {
      throw new Error(t('MEMBERS.INVITE_INVALID_EMAIL'));
    }
    if (members.some(m => m.email.toLowerCase() === email && isJoined(m))) {
      throw new Error(t('MEMBERS.INVITE_ALREADY_MEMBER'));
    }
    const res = await fetch(`/api/homes/${homeId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, accessToken: session?.access_token }),
    }).catch(() => null);
    if (res?.status === HTTP_STATUS_CODES.CONFLICT) {
      throw new Error(t('MEMBERS.INVITE_ALREADY_MEMBER'));
    }
    if (!res?.ok) throw new Error(t('MEMBERS.INVITE_FAILED'));
    const { member: row, emailSent } = (await res.json()) as {
      member: MemberRow;
      emailSent: boolean;
    };
    if (!emailSent) setNotice(t('MEMBERS.INVITE_EMAIL_FAILED', { email }));
    // Re-inviting a pending address or a requester upserts the same row, which
    // the list then appends, so drop the old copy first.
    setMembers(prev => prev.filter(m => m.id !== row.id));
    return toHomeMember(row);
  };

  const resolveJoinRequest = async (
    method: typeof HTTP_METHOD.POST | typeof HTTP_METHOD.DELETE,
    memberId: string,
  ) => {
    const res = await fetch(JOIN_REQUESTS_ENDPOINT(homeId), {
      method,
      headers: await jsonHeaders(),
      body: JSON.stringify({ memberId }),
    });
    return res.ok;
  };

  const approveRequest = async (memberId: string) => {
    const ok = await resolveJoinRequest(HTTP_METHOD.POST, memberId);
    if (ok) {
      setMembers(prev =>
        prev.map(m =>
          m.id === memberId ? { ...m, status: MEMBER_STATUS.ACCEPTED } : m,
        ),
      );
    }
    return ok;
  };

  const rejectRequest = async (memberId: string) => {
    const ok = await resolveJoinRequest(HTTP_METHOD.DELETE, memberId);
    if (ok) setMembers(prev => prev.filter(m => m.id !== memberId));
    return ok;
  };

  // Both throw on failure: the role form rolls back and the list keeps the row.
  const updateMemberRole = async (memberId: string, role: HomeRole) => {
    setNotice(null);
    const res = await fetch(`/api/homes/${homeId}/members`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        memberId,
        role,
        accessToken: session?.access_token,
      }),
    }).catch(() => null);
    if (!res?.ok) {
      setNotice(t('MEMBERS.UPDATE_FAILED'));
      throw new Error(t('MEMBERS.UPDATE_FAILED'));
    }
    setMembers(prev => prev.map(m => (m.id === memberId ? { ...m, role } : m)));
  };

  const deleteMember = async (memberId: string | number) => {
    setNotice(null);
    const res = await fetch(`/api/homes/${homeId}/members`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId, accessToken: session?.access_token }),
    }).catch(() => null);
    if (!res?.ok) {
      setNotice(t('MEMBERS.REMOVE_FAILED'));
      throw new Error(t('MEMBERS.REMOVE_FAILED'));
    }
  };

  if (!loaded) return <HomeDetailSkeleton section={section} />;

  const showGeneral = !section || section === HOME_SECTION.GENERAL;
  const showMembers = !section || section === HOME_SECTION.MEMBERS;

  return (
    <div className="space-y-5">
      {showGeneral && (
        <div className="space-y-4">
          <HomeForm
            name={name}
            description={description}
            onNameChange={handleNameChange}
            onDescriptionChange={handleDescriptionChange}
            status={status}
            disabled={!isOwner && !isAdmin}
          />
        </div>
      )}
      {showMembers && (
        <>
          <MemberList
            loading={!membersLoaded}
            members={members}
            setMembers={setMembers}
            isOwner={isOwner || isAdmin}
            isAdmin={isAdmin}
            onInvite={inviteMember}
            onDelete={deleteMember}
            onRoleChange={updateMemberRole}
            onApproveRequest={approveRequest}
            onRejectRequest={rejectRequest}
          />
          {notice && (
            <Text size="2" color="red" as="p" role="alert">
              {notice}
            </Text>
          )}
          {membersLoaded && (isOwner || isAdmin) && (
            <InviteLinkControls homeId={homeId} />
          )}
        </>
      )}
    </div>
  );
};
