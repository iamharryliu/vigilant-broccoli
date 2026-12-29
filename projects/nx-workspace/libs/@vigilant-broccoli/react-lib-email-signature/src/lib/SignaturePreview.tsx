'use client';

import { renderSignatureHtml } from './render-signature';
import { SignatureProfile } from './signature-profile';
import { DEMO_RECIPIENT, SignatureRecipient } from './signature-template';

export const SignaturePreview = ({
  template,
  recipient = DEMO_RECIPIENT,
  profile,
  className,
}: {
  template: string;
  recipient?: SignatureRecipient;
  profile?: Partial<SignatureProfile>;
  className?: string;
}) => (
  <div
    className={className}
    dangerouslySetInnerHTML={{
      __html: renderSignatureHtml(template, recipient, profile),
    }}
  />
);
