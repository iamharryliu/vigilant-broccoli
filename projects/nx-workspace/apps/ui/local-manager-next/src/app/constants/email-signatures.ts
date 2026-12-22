import type {
  SignatureProfile,
  SignatureTemplate,
} from '@vigilant-broccoli/react-lib-email-signature/render';

export type EmailSignature = SignatureTemplate & { isSelected: boolean };

export type EmailSignatureInput = Pick<EmailSignature, 'label' | 'template'>;

// Shown until the user saves their own details.
export const DEFAULT_SIGNATURE_PROFILE: SignatureProfile = {
  title: 'Software Developer',
  email: 'harryliu1995@gmail.com',
  phone: '+1 647 608 2991',
  website: 'https://harryliu.dev/',
  linkedin: 'https://www.linkedin.com/in/iamharryliu/',
  github: 'https://github.com/iamharryliu/',
  calendar:
    'https://calendar.google.com/calendar/embed?height=600&wkst=2&ctz=Europe%2FCopenhagen&showPrint=0&title=Calendar&&src=aGFycnlsaXUxOTk1QGdtYWlsLmNvbQ&src=aGFycnkubGl1QGVsdmExMS5zZQ&color=%237cb342&color=%23e67c73&color=%23b39ddb&src=ZW4uc3dlZGlzaCNob2xpZGF5QGdyb3VwLnYuY2FsZW5kYXIuZ29vZ2xlLmNvbQ',
  avatar: 'https://harryliu.dev/assets/email-signature/avatar.png',
};
