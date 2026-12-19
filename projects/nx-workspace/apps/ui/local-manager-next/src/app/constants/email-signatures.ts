import type { SignatureTemplate } from '@vigilant-broccoli/react-lib-email-signature/render';

export type EmailSignature = SignatureTemplate & { isSelected: boolean };

export type EmailSignatureInput = Pick<EmailSignature, 'label' | 'template'>;
