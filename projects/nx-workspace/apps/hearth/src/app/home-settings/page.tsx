'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import {
  IconTabList,
  SettingsGroup,
  Tabs,
  TabsContent,
  Text,
  cn,
} from '@vigilant-broccoli/react-lib';
import { PAGE_PADDING_CLASS } from '../../lib/page-layout';
import { DataTransferRows } from './DataTransferRows';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import {
  HOME_SECTION,
  HomeDetailView,
} from '../homes/components/HomeDetailView';
import { DeleteHomeRow } from '../homes/components/DeleteHomeCard';
import { HomeCreateForm } from '../homes/components/HomeCreateForm';
import { HomeDetailSkeleton } from '../homes/components/HomeDetailSkeleton';
import { supabase } from '../../../libs/supabase';
import { useCanCreateHome } from '../hooks/use-is-app-admin';
import { useRememberedTab } from '../hooks/use-remembered-tab';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import { useTranslation } from '../i18n';
import { ROUTES } from '../../lib/routes';
import {
  HOME_SETTINGS_TAB,
  HOME_SETTINGS_TAB_PARAM,
  HOME_SETTINGS_TABS,
} from '../../lib/home-settings-tabs';

const TAB = HOME_SETTINGS_TAB;
const HOME_SETTINGS_TAB_IDS = HOME_SETTINGS_TABS.map(({ id }) => id);
const TAB_STORAGE_KEY = 'home-settings:active-tab';

type Translate = ReturnType<typeof useTranslation>['t'];

const TAB_LABEL_KEYS: Record<string, Parameters<Translate>[0]> = {
  [HOME_SETTINGS_TAB.GENERAL]: 'HOME_SETTINGS.TABS.GENERAL',
  [HOME_SETTINGS_TAB.MEMBERS]: 'HOME_SETTINGS.TABS.MEMBERS',
};

export default function HomeSettingsPage() {
  return (
    <Suspense>
      <HomeSettings />
    </Suspense>
  );
}

function HomeSettings() {
  usePageTitle(PAGE_TITLES.HOME_SETTINGS);
  const router = useRouter();
  const tabParam = useSearchParams().get(HOME_SETTINGS_TAB_PARAM);
  const session = useAuth();
  const canCreateHome = useCanCreateHome();
  const { t } = useTranslation();
  const { homes, homesLoaded, selectedHomeId, refreshHomes } = useHome();
  const selectedHome = homes.find(h => h.id === selectedHomeId);

  const [tab, setTab] = useRememberedTab(
    TAB_STORAGE_KEY,
    HOME_SETTINGS_TAB_IDS,
  );

  // A `?tab=` link (sidebar search) selects its tab, including when the
  // search navigates while this page is already mounted.
  useEffect(() => {
    if (HOME_SETTINGS_TABS.some(({ id }) => id === tabParam))
      setTab(tabParam as string);
  }, [tabParam, setTab]);

  // Drop the link's param so searching for the same tab again is a URL
  // change and re-applies it.
  const handleTabChange = (value: string) => {
    setTab(value);
    if (tabParam) router.replace(ROUTES.HOME_SETTINGS);
  };
  const handleCreateHome = async (name: string, description: string) => {
    const { error } = await supabase
      .from('homes')
      .insert({ name, description, user_id: session?.user.id });
    if (error) return false;
    await refreshHomes();
    return true;
  };

  return (
    <div className={cn('max-w-2xl mx-auto space-y-6', PAGE_PADDING_CLASS)}>
      {!homesLoaded ? (
        <HomeDetailSkeleton section={HOME_SECTION.GENERAL} showTabs />
      ) : !selectedHome ? (
        canCreateHome ? (
          <HomeCreateForm onSubmit={handleCreateHome} />
        ) : (
          <Text size="2" color="gray">
            {t('HOME_SETTINGS.NO_HOME_NON_ADMIN')}
          </Text>
        )
      ) : (
        <Tabs value={tab} onValueChange={handleTabChange}>
          <IconTabList
            tabs={HOME_SETTINGS_TABS.map(({ id, Icon }) => ({
              value: id,
              Icon,
              label: t(TAB_LABEL_KEYS[id]),
            }))}
          />

          <TabsContent value={TAB.GENERAL} className="mt-3 space-y-6">
            <HomeDetailView
              homeId={String(selectedHome.id)}
              section={HOME_SECTION.GENERAL}
            />
            <section className="space-y-3">
              <Text size="3" weight="medium">
                {t('HOME_SETTINGS.DATA')}
              </Text>
              <SettingsGroup>
                <DataTransferRows homeId={selectedHome.id} />
                {selectedHome.isOwner && (
                  <DeleteHomeRow homeId={selectedHome.id} />
                )}
              </SettingsGroup>
            </section>
          </TabsContent>

          <TabsContent value={TAB.MEMBERS} className="mt-3">
            <HomeDetailView
              homeId={String(selectedHome.id)}
              section={HOME_SECTION.MEMBERS}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
