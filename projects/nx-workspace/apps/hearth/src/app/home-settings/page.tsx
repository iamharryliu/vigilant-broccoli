'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import {
  Button,
  Checkbox,
  IconTabList,
  Tabs,
  TabsContent,
  Text,
  cn,
} from '@vigilant-broccoli/react-lib';
import { PAGE_PADDING_CLASS } from '../../lib/page-layout';
import { JSON_CONTENT_TYPE } from '@vigilant-broccoli/common-js';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import {
  HOME_SECTION,
  HomeDetailView,
} from '../homes/components/HomeDetailView';
import { DeleteHomeCard } from '../homes/components/DeleteHomeCard';
import { HomeCreateForm } from '../homes/components/HomeCreateForm';
import { HomeDetailSkeleton } from '../homes/components/HomeDetailSkeleton';
import { supabase } from '../../../libs/supabase';
import { HOME_DATA_EXPORT_GROUPS } from '../../lib/export-groups';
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
  [HOME_SETTINGS_TAB.DATA]: 'HOME_SETTINGS.TABS.DATA',
};

// Only these have an /api/<key>/import route.
const IMPORTABLE_KEYS: string[] = ['where-is', 'kitchen-planner'];

const EXPORT_OPTIONS = [
  { key: 'kitchen-planner', label: 'Kitchen Planner' },
  { key: 'where-is', label: 'Storage Manager' },
  ...HOME_DATA_EXPORT_GROUPS,
]
  .map(({ key, label }) => ({ key, label }))
  .sort((a, b) => a.label.localeCompare(b.label));

const HOME_DATA_KEYS = HOME_DATA_EXPORT_GROUPS.map(({ key }) => key);

type ExportKey = string;

const downloadJson = (data: unknown, filename: string) => {
  const url = URL.createObjectURL(
    new Blob([typeof data === 'string' ? data : JSON.stringify(data)], {
      type: JSON_CONTENT_TYPE,
    }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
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
  }, [tabParam]);

  // Drop the link's param so searching for the same tab again is a URL
  // change and re-applies it.
  const handleTabChange = (value: string) => {
    setTab(value);
    if (tabParam) router.replace(ROUTES.HOME_SETTINGS);
  };
  const [selected, setSelected] = useState<Set<ExportKey>>(new Set());
  const importFileRef = useRef<HTMLInputElement>(null);

  const toggle = (key: ExportKey) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const allSelected = EXPORT_OPTIONS.every(({ key }) => selected.has(key));
  const toggleAll = () =>
    setSelected(
      allSelected ? new Set() : new Set(EXPORT_OPTIONS.map(({ key }) => key)),
    );

  const handleExport = async () => {
    if (!selectedHomeId || !session?.access_token) return;
    for (const key of selected) {
      const filename = `${key}-export-${selectedHomeId}-${Date.now()}.json`;
      const url = HOME_DATA_KEYS.includes(key)
        ? `/api/home-data/export?group=${key}&homeId=${selectedHomeId}`
        : `/api/${key}/export?homeId=${selectedHomeId}`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      downloadJson(await res.text(), filename);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedHomeId || !session) return;
    const text = await file.text();
    const importData = JSON.parse(text);
    for (const key of selected) {
      if (!IMPORTABLE_KEYS.includes(key)) continue;
      await fetch(`/api/${key}/import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          importData,
          homeId: selectedHomeId,
          userId: session.user.id,
        }),
      });
    }
    if (importFileRef.current) importFileRef.current.value = '';
  };

  const handleCreateHome = async (name: string, description: string) => {
    await supabase
      .from('homes')
      .insert({ name, description, user_id: session?.user.id });
    await refreshHomes();
  };

  return (
    <div className={cn('max-w-2xl mx-auto space-y-6', PAGE_PADDING_CLASS)}>
      {!homesLoaded ? (
        <HomeDetailSkeleton section={HOME_SECTION.GENERAL} showTabs />
      ) : !selectedHome ? (
        <HomeCreateForm onSubmit={handleCreateHome} />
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
            {selectedHome.isOwner && (
              <DeleteHomeCard homeId={selectedHome.id} />
            )}
          </TabsContent>

          <TabsContent value={TAB.MEMBERS} className="mt-3">
            <HomeDetailView
              homeId={String(selectedHome.id)}
              section={HOME_SECTION.MEMBERS}
            />
          </TabsContent>

          <TabsContent value={TAB.DATA} className="mt-3 space-y-3">
            <Text size="3" weight="medium">
              {t('HOME_SETTINGS.EXPORT.TITLE')}
            </Text>
            <div className="border border-border rounded-lg divide-y divide-border">
              <label className="flex items-center gap-3 px-4 py-2 cursor-pointer hover:bg-gray-50">
                <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                <Text size="2" weight="medium">
                  {t('HOME_SETTINGS.EXPORT.SELECT_ALL')}
                </Text>
              </label>
              {EXPORT_OPTIONS.map(({ key, label }) => (
                <label
                  key={key}
                  className="flex items-center gap-3 px-4 py-2 cursor-pointer hover:bg-gray-50"
                >
                  <Checkbox
                    checked={selected.has(key)}
                    onCheckedChange={() => toggle(key)}
                  />
                  <Text size="2">{label}</Text>
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={handleExport} disabled={selected.size === 0}>
                {t('HOME_SETTINGS.EXPORT.EXPORT')}
              </Button>
              <Button
                onClick={() => importFileRef.current?.click()}
                disabled={
                  ![...selected].some(key => IMPORTABLE_KEYS.includes(key))
                }
              >
                {t('HOME_SETTINGS.EXPORT.IMPORT')}
              </Button>
              <input
                ref={importFileRef}
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
