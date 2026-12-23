import { createContext } from 'react';
import {
  DEFAULT_SIGNATURE_MANAGER_COPY,
  SignatureManagerCopy,
} from './signature-copy';
import { SignatureProfile } from './signature-profile';
import { DEMO_RECIPIENT, SignatureRecipient } from './signature-template';

// CRUDItemList renders FormComponent and ListItemComponent itself, so copy and
// the preview recipient and profile reach them through context instead of props.
export const SignatureManagerContext = createContext<{
  copy: SignatureManagerCopy;
  recipient: SignatureRecipient;
  profile?: Partial<SignatureProfile>;
  selectedId: string;
}>({
  copy: DEFAULT_SIGNATURE_MANAGER_COPY,
  recipient: DEMO_RECIPIENT,
  selectedId: '',
});
