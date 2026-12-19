'use client';

import { renderSignatureHtml } from './render-signature';
import { DEMO_RECIPIENT, SignatureRecipient } from './signature-template';

export const SignaturePreview = ({
  template,
  recipient = DEMO_RECIPIENT,
  className,
}: {
  template: string;
  recipient?: SignatureRecipient;
  className?: string;
}) => (
  <div
    className={className}
    dangerouslySetInnerHTML={{
      __html: renderSignatureHtml(template, recipient),
    }}
  />
);
