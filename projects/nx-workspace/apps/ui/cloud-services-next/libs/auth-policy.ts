export const OWNER_EMAIL = 'harryliu1995@gmail.com';

export const isOwnerEmail = (email: string | null | undefined): boolean =>
  email?.toLowerCase() === OWNER_EMAIL;
