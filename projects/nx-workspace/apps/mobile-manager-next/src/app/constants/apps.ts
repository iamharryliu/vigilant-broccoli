import {
  Activity,
  AudioLines,
  Clapperboard,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  Music,
  Newspaper,
  FileText,
  FolderGit2,
  GitPullRequest,
  GitBranch,
  Globe,
  Instagram,
  Play,
  Rocket,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

export type AppEntry = {
  label: string;
  webUrl: string;
  iosUrl?: string;
  androidPackage?: string;
  tileColor: string;
  icon: LucideIcon;
};

const LEISURE_APPS: AppEntry[] = [
  {
    label: 'Instagram',
    webUrl: 'https://www.instagram.com',
    iosUrl: 'instagram://',
    androidPackage: 'com.instagram.android',
    tileColor: 'bg-pink-600',
    icon: Instagram,
  },
  {
    label: 'Jellyfin',
    webUrl: 'http://jellyfin-pi.echidna-rohu.ts.net:8096',
    iosUrl: 'jellyfin://',
    androidPackage: 'org.jellyfin.mobile',
    tileColor: 'bg-purple-600',
    icon: Clapperboard,
  },
  {
    label: 'Reddit',
    webUrl: 'https://www.reddit.com',
    iosUrl: 'reddit://',
    androidPackage: 'com.reddit.frontpage',
    tileColor: 'bg-orange-600',
    icon: Newspaper,
  },
  {
    label: 'Shazam',
    webUrl: 'https://www.shazam.com',
    iosUrl: 'shazam://',
    androidPackage: 'com.shazam.android',
    tileColor: 'bg-sky-500',
    icon: AudioLines,
  },
  {
    label: 'Spotify',
    webUrl: 'https://open.spotify.com',
    iosUrl: 'spotify:',
    androidPackage: 'com.spotify.music',
    tileColor: 'bg-green-600',
    icon: Music,
  },
  {
    label: 'YouTube',
    webUrl: 'https://www.youtube.com',
    iosUrl: 'youtube://',
    androidPackage: 'com.google.android.youtube',
    tileColor: 'bg-red-600',
    icon: Play,
  },
];

// Ordered by use rather than alphabetically.
const PRODUCTIVITY_APPS: AppEntry[] = [
  {
    label: 'Chrome',
    webUrl: 'https://www.google.com',
    iosUrl: 'googlechrome://',
    androidPackage: 'com.android.chrome',
    tileColor: 'bg-yellow-500',
    icon: Globe,
  },
  {
    label: 'Gmail',
    webUrl: 'https://mail.google.com',
    iosUrl: 'googlegmail://',
    androidPackage: 'com.google.android.gm',
    tileColor: 'bg-rose-500',
    icon: Mail,
  },
  {
    label: 'Proton Mail',
    webUrl: 'https://mail.proton.me',
    iosUrl: 'protonmail://',
    androidPackage: 'ch.protonmail.android',
    tileColor: 'bg-violet-600',
    icon: Mail,
  },
  {
    label: 'Ente Auth',
    webUrl: 'https://auth.ente.com',
    iosUrl: 'enteauth://',
    androidPackage: 'io.ente.auth',
    tileColor: 'bg-emerald-600',
    icon: ShieldCheck,
  },
];

const UTILITY_APPS: AppEntry[] = [
  {
    label: 'Docs',
    webUrl: 'https://docs.harryliu.dev',
    tileColor: 'bg-blue-600',
    icon: FileText,
  },
  {
    label: 'Google Maps',
    webUrl: 'https://www.google.com/maps',
    iosUrl: 'comgooglemaps://',
    androidPackage: 'com.google.android.apps.maps',
    tileColor: 'bg-blue-600',
    icon: MapPin,
  },
];

const COMMUNICATION_APPS: AppEntry[] = [
  {
    label: 'Messenger',
    webUrl: 'https://www.messenger.com',
    iosUrl: 'fb-messenger://',
    androidPackage: 'com.facebook.orca',
    tileColor: 'bg-blue-600',
    icon: MessageSquare,
  },
  {
    label: 'WeChat',
    webUrl: 'https://web.wechat.com',
    iosUrl: 'weixin://',
    androidPackage: 'com.tencent.mm',
    tileColor: 'bg-emerald-600',
    icon: MessagesSquare,
  },
  {
    label: 'WhatsApp',
    webUrl: 'https://web.whatsapp.com',
    iosUrl: 'whatsapp://',
    androidPackage: 'com.whatsapp',
    tileColor: 'bg-green-600',
    icon: MessageCircle,
  },
];

const DEVELOPMENT_APPS: AppEntry[] = [
  {
    label: 'Actions',
    webUrl: 'https://github.com/iamharryliu/vigilant-broccoli/actions',
    tileColor: 'bg-sky-600',
    icon: Workflow,
  },
  {
    label: 'Deployments',
    webUrl: 'https://deployments.vigilant-broccoli.app',
    tileColor: 'bg-amber-600',
    icon: Rocket,
  },
  {
    label: 'GitHub',
    webUrl: 'https://github.com',
    iosUrl: 'github://',
    androidPackage: 'com.github.android',
    tileColor: 'bg-gray-900 dark:bg-gray-700',
    icon: GitBranch,
  },
  {
    label: 'Projects',
    webUrl: 'https://projects.vigilant-broccoli.app',
    tileColor: 'bg-emerald-600',
    icon: FolderGit2,
  },
  {
    label: 'Pulls',
    webUrl: 'https://github.com/iamharryliu/vigilant-broccoli/pulls',
    tileColor: 'bg-indigo-600',
    icon: GitPullRequest,
  },
  {
    label: 'Status',
    webUrl: 'https://status.vigilant-broccoli.app',
    tileColor: 'bg-teal-600',
    icon: Activity,
  },
];

export type AppSection = {
  titleKey:
    | 'APPS.PRODUCTIVITY'
    | 'APPS.UTILITY'
    | 'APPS.COMMUNICATION'
    | 'APPS.DEVELOPMENT'
    | 'APPS.LEISURE';
  apps: AppEntry[];
};

export const APP_SECTIONS: AppSection[] = [
  { titleKey: 'APPS.PRODUCTIVITY', apps: PRODUCTIVITY_APPS },
  { titleKey: 'APPS.UTILITY', apps: UTILITY_APPS },
  { titleKey: 'APPS.COMMUNICATION', apps: COMMUNICATION_APPS },
  { titleKey: 'APPS.DEVELOPMENT', apps: DEVELOPMENT_APPS },
  { titleKey: 'APPS.LEISURE', apps: LEISURE_APPS },
];
