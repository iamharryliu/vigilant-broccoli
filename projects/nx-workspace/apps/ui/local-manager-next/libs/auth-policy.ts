import { EMAIL_ADDRESS } from '@harry/personal';

// Signed-in Supabase users who may start or steer local agent processes.
export const OWNER_EMAILS: readonly string[] = [EMAIL_ADDRESS].map(email =>
  email.toLowerCase(),
);

export const isOwnerEmail = (email: string | null | undefined): boolean =>
  !!email && OWNER_EMAILS.includes(email.toLowerCase());
