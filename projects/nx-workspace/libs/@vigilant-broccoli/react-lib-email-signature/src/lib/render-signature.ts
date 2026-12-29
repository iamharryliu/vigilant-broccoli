import { sanitizeSignatureHtml } from './sanitize-signature';
import { SignatureProfile } from './signature-profile';
import { renderTemplate, SignatureRecipient } from './signature-template';

export const renderSignatureHtml = (
  template: string,
  recipient: SignatureRecipient,
  profile?: Partial<SignatureProfile>,
): string =>
  sanitizeSignatureHtml(renderTemplate(template, recipient, profile));
