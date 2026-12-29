import { DEMO_USER, IS_DEMO } from './demo/demo-mode';

export const ALLOWED_EMAIL = 'harryliu1995@gmail.com';

const allowedEmail = IS_DEMO ? DEMO_USER.email : ALLOWED_EMAIL;

export const isAllowedEmail = (email: string | null | undefined): boolean =>
  email?.toLowerCase() === allowedEmail;
