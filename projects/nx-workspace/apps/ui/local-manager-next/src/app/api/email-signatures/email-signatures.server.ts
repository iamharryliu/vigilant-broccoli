import { google } from 'googleapis';
import { HTTP_STATUS_CODES } from '@vigilant-broccoli/common-js';
import {
  EMPTY_SIGNATURE_PROFILE,
  recipientFromFullName,
  renderSignatureHtml,
  SignatureProfile,
} from '@vigilant-broccoli/react-lib-email-signature/render';
import { getGoogleAccessTokenForRequest } from '../../../../libs/google-token';
import { RequestUser } from '../../../../libs/server-auth';
import { supabaseAdmin } from '../../../lib/supabase-admin';
import {
  DEFAULT_SIGNATURE_PROFILE,
  type EmailSignature,
} from '../../constants/email-signatures';

export const EMAIL_SIGNATURES_TABLE = 'email_signatures';
export const EMAIL_SIGNATURE_PROFILES_TABLE = 'email_signature_profiles';
export const EMAIL_SIGNATURE_COLUMNS =
  'id, label, template, is_selected, created_at';

type EmailSignatureRow = {
  id: string;
  label: string;
  template: string;
  is_selected: boolean;
};

export const toEmailSignature = (row: EmailSignatureRow): EmailSignature => ({
  id: row.id,
  label: row.label,
  template: row.template,
  isSelected: row.is_selected,
});

export const jsonError = (error: string, status: number) =>
  Response.json({ error }, { status });

export const unauthorized = () =>
  jsonError('Unauthorized', HTTP_STATUS_CODES.UNAUTHORIZED);

export const notFound = () =>
  jsonError('Not found', HTTP_STATUS_CODES.INVALID_PATH);

export const missingFields = () =>
  jsonError('label and template are required', HTTP_STATUS_CODES.BAD_REQUEST);

const statusOf = (error: unknown): number | undefined =>
  (error as { status?: number })?.status ??
  (error as { code?: number })?.code ??
  (error as { response?: { status?: number } })?.response?.status;

// 401 (no stored Google token, or it expired) and 403 (token lacks the
// gmail.settings.basic scope) both mean the user must sign in with Google
// again; the UI shows its reconnect prompt for either.
export const gmailErrorResponse = (error: unknown) => {
  const status = statusOf(error);
  const message = error instanceof Error ? error.message : 'Gmail push failed';
  if (
    status === HTTP_STATUS_CODES.UNAUTHORIZED ||
    status === HTTP_STATUS_CODES.FORBIDDEN
  )
    return jsonError(message, status);
  console.error('[email-signatures] Gmail push failed', error);
  return jsonError(message, HTTP_STATUS_CODES.BAD_GATEWAY);
};

// Stored values over the defaults, so a user who never saved still gets a
// filled-in signature, and only known string fields reach the template.
export const pickProfile = (
  input: unknown,
  base: SignatureProfile,
): SignatureProfile => {
  const source = (input ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(base).map(([field, fallback]) => [
      field,
      typeof source[field] === 'string'
        ? (source[field] as string).trim()
        : fallback,
    ]),
  ) as SignatureProfile;
};

export const findUserProfile = async (
  userEmail: string,
): Promise<SignatureProfile> => {
  const { data, error } = await supabaseAdmin
    .from(EMAIL_SIGNATURE_PROFILES_TABLE)
    .select('profile')
    .eq('user_email', userEmail)
    .maybeSingle();
  if (error) throw error;
  return data
    ? pickProfile(data.profile, EMPTY_SIGNATURE_PROFILE)
    : DEFAULT_SIGNATURE_PROFILE;
};

export const pushSignatureToGmail = async (
  request: Request,
  user: RequestUser,
  template: string,
  profile?: SignatureProfile,
) => {
  const accessToken = await getGoogleAccessTokenForRequest(request);
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const signature = renderSignatureHtml(
    template,
    recipientFromFullName(user.email, user.name),
    profile ?? (await findUserProfile(user.email)),
  );
  await google.gmail({ version: 'v1', auth }).users.settings.sendAs.patch({
    userId: 'me',
    sendAsEmail: user.email,
    requestBody: { signature },
  });
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A non-uuid id would make Postgres reject the query; treat it as not found.
export const findUserSignature = async (userEmail: string, id: string) => {
  if (!UUID_PATTERN.test(id)) return null;
  const { data, error } = await supabaseAdmin
    .from(EMAIL_SIGNATURES_TABLE)
    .select(EMAIL_SIGNATURE_COLUMNS)
    .eq('user_email', userEmail)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data as EmailSignatureRow | null;
};
