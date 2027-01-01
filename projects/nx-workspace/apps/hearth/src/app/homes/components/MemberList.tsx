'use client';

import { useState } from 'react';
import { Button, Text } from '@vigilant-broccoli/react-lib';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Heading,
  Input,
  Select,
  Skeleton,
  UserAvatar,
} from '@vigilant-broccoli/react-lib';
import {
  CRUDFormProps,
  CRUDItemList,
} from '@vigilant-broccoli/react-lib-crud-list';
import { FORM_TYPE } from '@vigilant-broccoli/common-js';
import {
  HOME_ROLE,
  HomeMember,
  HomeRole,
  MEMBER_ORIGIN,
  MEMBER_STATUS,
} from '../../../lib/types';
import { useTranslation } from '../../i18n';

const ROLE_LABEL: Record<string, string> = {
  [HOME_ROLE.OWNER]: 'Owner',
  [HOME_ROLE.ADMIN]: 'Admin',
  [HOME_ROLE.MEMBER]: 'Member',
};

const ASSIGNABLE_ROLE_OPTIONS: HomeRole[] = [HOME_ROLE.MEMBER, HOME_ROLE.ADMIN];

const MEMBER_COPY = {
  LIST: { TITLE: 'Members', EMPTY_MESSAGE: 'No members yet.' },
  [FORM_TYPE.CREATE]: {
    TITLE: 'Invite Member',
    DESCRIPTION: 'Send an invite to a new member by email.',
  },
  [FORM_TYPE.UPDATE]: { TITLE: 'Update Member', DESCRIPTION: '' },
};

const MEMBER_DELETE_CONFIRMATION = {
  title: 'Remove user',
  description:
    'Remove this user from the home? They lose access immediately, and a pending invite is cancelled.',
  label: 'Remove user',
};

const DEFAULT_MEMBER: HomeMember = {
  id: '',
  email: '',
  status: MEMBER_STATUS.PENDING,
  role: HOME_ROLE.MEMBER,
  createdAt: '',
};

const MemberFormComponent = ({
  formType,
  initialFormValues,
  submitHandler,
  saveHandler,
}: CRUDFormProps<HomeMember>) => {
  const [email, setEmail] = useState(initialFormValues.email);
  const [role, setRole] = useState<HomeRole>(initialFormValues.role);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [confirmingAdmin, setConfirmingAdmin] = useState(false);

  const handleRoleSelect = (next: HomeRole) => {
    if (next === HOME_ROLE.ADMIN && role !== HOME_ROLE.ADMIN) {
      setConfirmingAdmin(true);
      return;
    }
    handleRoleChange(next);
  };

  const handleRoleChange = async (next: HomeRole) => {
    const previous = role;
    setRole(next);
    try {
      await saveHandler?.(
        { ...initialFormValues, email, role: next },
        formType,
      );
    } catch {
      setRole(previous);
    }
  };

  const handleSubmit = async () => {
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitHandler({ ...initialFormValues, email, role }, formType);
    } catch (e) {
      setSubmitError((e as Error).message);
    }
    setSubmitting(false);
  };

  return (
    <div className="flex flex-col gap-3 mt-3">
      <div>
        <Text size="1" weight="medium" as="p" mb="1">
          Email
        </Text>
        <Input
          placeholder="member@example.com"
          type="email"
          value={email}
          onChange={e => {
            setEmail(e.target.value);
            setSubmitError(null);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && formType === FORM_TYPE.CREATE)
              handleSubmit();
          }}
          disabled={formType === FORM_TYPE.UPDATE}
        />
        {submitError && (
          <Text size="1" color="red" as="p" className="mt-1" role="alert">
            {submitError}
          </Text>
        )}
      </div>
      {formType === FORM_TYPE.UPDATE && (
        <div>
          <Text size="1" weight="medium" as="p" mb="1">
            Role
          </Text>
          <Select
            value={role}
            onValueChange={handleRoleSelect}
            options={ASSIGNABLE_ROLE_OPTIONS}
            displayMapper={ROLE_LABEL}
          />
          <AlertDialog open={confirmingAdmin} onOpenChange={setConfirmingAdmin}>
            <AlertDialogContent className="sm:max-w-[425px]">
              <AlertDialogHeader>
                <AlertDialogTitle>Make {email} an admin?</AlertDialogTitle>
                <AlertDialogDescription>
                  Admins can manage this home&apos;s settings and approve join
                  requests.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel asChild>
                  <Button variant="outline">Cancel</Button>
                </AlertDialogCancel>
                <AlertDialogAction asChild>
                  <Button onClick={() => handleRoleChange(HOME_ROLE.ADMIN)}>
                    Make admin
                  </Button>
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
      {formType === FORM_TYPE.CREATE && (
        <div className="flex justify-end">
          <Button
            onClick={handleSubmit}
            disabled={!email.trim() || submitting}
            className="cursor-pointer"
          >
            Send Invite
          </Button>
        </div>
      )}
    </div>
  );
};

const JoinRequestActions = ({
  item,
  onApprove,
  onReject,
}: {
  item: HomeMember;
  onApprove: (memberId: string) => Promise<boolean>;
  onReject: (memberId: string) => Promise<boolean>;
}) => {
  const { t } = useTranslation();
  const [resolving, setResolving] = useState(false);
  const [failed, setFailed] = useState(false);

  const resolve = async (action: (memberId: string) => Promise<boolean>) => {
    setResolving(true);
    setFailed(false);
    const ok = await action(item.id);
    // On success the row changes or leaves the list, so only a failure re-enables.
    if (!ok) {
      setFailed(true);
      setResolving(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {failed && (
        <Text size="1" color="red">
          {t('MEMBERS.RESOLVE_FAILED')}
        </Text>
      )}
      <Button
        size="xs"
        onClick={() => resolve(onApprove)}
        disabled={resolving}
        className="cursor-pointer"
      >
        {resolving ? t('MEMBERS.RESOLVING') : t('MEMBERS.APPROVE')}
      </Button>
      <Button
        size="xs"
        variant="outline"
        onClick={() => resolve(onReject)}
        disabled={resolving}
        className="cursor-pointer"
      >
        {t('MEMBERS.REJECT')}
      </Button>
    </div>
  );
};

const MemberListItem = ({
  item,
  canManage,
  onApprove,
  onReject,
}: {
  item: HomeMember;
  canManage: boolean;
  onApprove: (memberId: string) => Promise<boolean>;
  onReject: (memberId: string) => Promise<boolean>;
}) => {
  const { t } = useTranslation();
  const isItemOwner = item.role === HOME_ROLE.OWNER;
  const isPending = !isItemOwner && item.status === MEMBER_STATUS.PENDING;
  const isJoinRequest = isPending && item.origin === MEMBER_ORIGIN.REQUESTED;
  return (
    <div className="flex items-center gap-2 w-full">
      <UserAvatar name={item.email} />
      <Text size="2" className="flex-1 min-w-0 truncate">
        {item.email}
      </Text>
      {isJoinRequest && canManage && (
        <JoinRequestActions
          item={item}
          onApprove={onApprove}
          onReject={onReject}
        />
      )}
      {isPending && (
        <Badge variant="soft" color="orange" size="1">
          {isJoinRequest ? t('MEMBERS.REQUESTED') : 'pending'}
        </Badge>
      )}
      <Badge variant="soft" color={isItemOwner ? 'blue' : 'gray'} size="1">
        {ROLE_LABEL[item.role] ?? item.role}
      </Badge>
    </div>
  );
};

const SKELETON_ROW_COUNT = 3;

export const MemberListSkeleton = () => {
  const { t } = useTranslation();
  return (
    <div
      className="space-y-4"
      aria-busy="true"
      aria-label={t('HOME_SETTINGS.LOADING_MEMBERS')}
    >
      <div className="flex justify-between items-center">
        <Heading>{MEMBER_COPY.LIST.TITLE}</Heading>
        <Skeleton className="h-8 w-8" />
      </div>
      {Array.from({ length: SKELETON_ROW_COUNT }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-2">
          <Skeleton className="h-10 w-10 rounded-full shrink-0" />
          <Skeleton className="h-4 flex-1 max-w-56" />
          <Skeleton className="h-5 w-16 rounded-full ml-auto" />
        </div>
      ))}
    </div>
  );
};

type Props = {
  loading?: boolean;
  members: HomeMember[];
  setMembers: React.Dispatch<React.SetStateAction<HomeMember[]>>;
  isOwner: boolean;
  isAdmin: boolean;
  onInvite: (member: HomeMember) => Promise<HomeMember>;
  onDelete: (memberId: string | number) => Promise<void>;
  onRoleChange: (memberId: string, role: HomeRole) => Promise<void>;
  onApproveRequest: (memberId: string) => Promise<boolean>;
  onRejectRequest: (memberId: string) => Promise<boolean>;
};

export const MemberList = ({
  loading,
  members,
  setMembers,
  isOwner,
  isAdmin: _isAdmin,
  onInvite,
  onDelete,
  onRoleChange,
  onApproveRequest,
  onRejectRequest,
}: Props) =>
  loading ? (
    <MemberListSkeleton />
  ) : (
    <CRUDItemList
      items={members}
      setItems={setMembers}
      createItem={isOwner ? onInvite : undefined}
      createItemFormDefaultValues={DEFAULT_MEMBER}
      updateItem={
        isOwner
          ? async (member: HomeMember) => {
              await onRoleChange(member.id, member.role);
            }
          : undefined
      }
      deleteItem={isOwner ? onDelete : undefined}
      deleteConfirmation={MEMBER_DELETE_CONFIRMATION}
      showDialogCloseButton
      FormComponent={MemberFormComponent}
      ListItemComponent={({ item }) => (
        <MemberListItem
          item={item}
          canManage={isOwner}
          onApprove={onApproveRequest}
          onReject={onRejectRequest}
        />
      )}
      copy={MEMBER_COPY}
      showEllipsis={isOwner}
      canShowEllipsis={(item: HomeMember) => item.role !== HOME_ROLE.OWNER}
    />
  );
