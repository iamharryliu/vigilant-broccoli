'use client';

import { Skeleton, Text } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../../i18n';
import { MemberListSkeleton } from './MemberList';

// Same values as `HOME_SECTION`, which cannot be imported here without a cycle.
type Section = 'general' | 'members';

type Props = {
  // Mirrors the section the loaded view renders; omit to show every section.
  section?: Section;
  // Placeholder for the settings page's tab strip, which is not mounted yet.
  showTabs?: boolean;
};

export const HomeDetailSkeleton = ({ section, showTabs }: Props) => {
  const { t } = useTranslation();
  const showGeneral = !section || section === 'general';
  const showMembers = !section || section === 'members';
  const fieldLabels = [
    t('HOME_SETTINGS.FORM.NAME'),
    t('HOME_SETTINGS.FORM.DESCRIPTION'),
  ];

  return (
    <div aria-busy="true" aria-label={t('HOME_SETTINGS.LOADING_HOME')}>
      {showTabs && <Skeleton className="mb-3 h-8 w-60 rounded-md" />}
      <div className="space-y-5">
        {showGeneral && (
          <div className="flex flex-col gap-3">
            {fieldLabels.map(label => (
              <div key={label}>
                <Text size="1" weight="medium" as="p" mb="1">
                  {label}
                </Text>
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        )}
        {showMembers && <MemberListSkeleton />}
      </div>
    </div>
  );
};
