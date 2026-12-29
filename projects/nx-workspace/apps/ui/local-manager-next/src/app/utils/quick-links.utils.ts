import { HTTP_METHOD, HTTP_HEADERS } from '@vigilant-broccoli/common-js';
import { type ShellExecuteHandler } from '@vigilant-broccoli/react-lib-quick-links';
import { toast } from '@vigilant-broccoli/react-lib/toaster';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { authFetch } from '../../../libs/auth';

// Confirms a copy link (such as a phone number) reached the clipboard.
export const handleCopied = (value: string) => {
  toast.success(`Copied ${value}`);
};

export const handleShellExecute: ShellExecuteHandler = async (
  type,
  target,
  args,
) => {
  const response = await authFetch(API_ENDPOINTS.SHELL_EXECUTE, {
    method: HTTP_METHOD.POST,
    headers: {
      ...HTTP_HEADERS.CONTENT_TYPE.JSON,
    },
    body: JSON.stringify({ type, target, args }),
  });

  if (!response.ok) {
    console.error('Failed to execute shell command');
  }
};
