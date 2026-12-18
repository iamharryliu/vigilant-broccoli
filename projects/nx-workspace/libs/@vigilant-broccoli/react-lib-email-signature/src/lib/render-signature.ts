import { sanitizeSignatureHtml } from './sanitize-signature';
import { renderTemplate, SignatureRecipient } from './signature-template';

export const renderSignatureHtml = (
  template: string,
  recipient: SignatureRecipient,
): string => sanitizeSignatureHtml(renderTemplate(template, recipient));
