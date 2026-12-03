export const WHERE_IS_TAB_PARAM = 'tab';

export const WHERE_IS_TAB = {
  STORAGE_AREAS: 'storage-areas',
  ROOMS: 'rooms',
  SETTINGS: 'settings',
} as const;

// The first tab is the default.
export const WHERE_IS_TABS: string[] = [
  WHERE_IS_TAB.STORAGE_AREAS,
  WHERE_IS_TAB.ROOMS,
  WHERE_IS_TAB.SETTINGS,
];
