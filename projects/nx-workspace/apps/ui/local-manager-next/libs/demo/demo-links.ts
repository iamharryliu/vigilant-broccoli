import { OPEN_TYPE, type QuickLink } from '@vigilant-broccoli/common-js';
import { DEMO_USER } from './demo-mode';

const link = (label: string, target: string, subgroup: string): QuickLink => ({
  label,
  target,
  type: OPEN_TYPE.BROWSER,
  subgroup,
});

// Stands in for PASTEBIN_LINKS, which are the owner's real profiles.
export const DEMO_PASTEBIN_LINKS: QuickLink[] = [
  link('Website', 'https://alex-rivera.example.com', 'Personal'),
  link(DEMO_USER.EMAIL, `mailto:${DEMO_USER.EMAIL}`, 'Contact'),
  link('Resume', 'https://alex-rivera.example.com/resume', 'Career'),
  link('Portfolio', 'https://alex-rivera.example.com/projects', 'Software'),
  link(
    'Climbing club',
    'https://climbing.example.com',
    'Interests and Hobbies',
  ),
];
