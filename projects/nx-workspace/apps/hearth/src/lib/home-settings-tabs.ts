import { Database, Settings, Users } from 'lucide-react';

export const HOME_SETTINGS_TAB_PARAM = 'tab';

export const HOME_SETTINGS_TAB = {
  GENERAL: 'general',
  MEMBERS: 'members',
  DATA: 'data',
} as const;

// The first tab is the default.
export const HOME_SETTINGS_TABS = [
  { id: HOME_SETTINGS_TAB.GENERAL, Icon: Settings },
  { id: HOME_SETTINGS_TAB.MEMBERS, Icon: Users },
  { id: HOME_SETTINGS_TAB.DATA, Icon: Database },
];
