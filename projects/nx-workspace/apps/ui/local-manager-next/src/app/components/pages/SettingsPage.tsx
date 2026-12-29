'use client';

import { useState } from 'react';
import { Mail, SlidersHorizontal, UserRound } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Heading,
  SignOutButton,
  TABS_VARIANT,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ThemePreferenceControl,
} from '@vigilant-broccoli/react-lib';
import { signOut, useAuth } from '../../../../libs/auth';
import { IS_DEMO } from '../../../../libs/demo/demo-mode';
import { KEYBOARD_SHORTCUTS_MARKDOWN } from '../../content/keyboard-shortcuts.md';
import { EmailManagement } from '../settings/EmailManagement';
import { ProfileSettings } from '../settings/ProfileSettings';

const SECTION_DIVIDER_CLASSES = 'my-6 border-gray-200 dark:border-gray-800';
const TAB_ICON_SIZE = 16;
const SETTINGS_TAB = {
  GENERAL: 'general',
  EMAIL: 'email',
  PROFILE: 'profile',
} as const;

export function SettingsPage() {
  const session = useAuth();
  const [tab, setTab] = useState<string>(SETTINGS_TAB.GENERAL);
  // Email signatures push to Gmail with the signed-in user's Google token, so
  // the tab needs a session and has no demo counterpart.
  const showEmailManagement = Boolean(session) && !IS_DEMO;

  return (
    <div className="w-full min-h-screen">
      <div className="p-6 max-w-4xl mx-auto">
        <Heading size="8" mb="2">
          Settings
        </Heading>
        <Tabs
          value={showEmailManagement ? tab : SETTINGS_TAB.GENERAL}
          onValueChange={setTab}
          variant={TABS_VARIANT.UNDERLINE}
        >
          <TabsList>
            <TabsTrigger value={SETTINGS_TAB.GENERAL} className="gap-2">
              <SlidersHorizontal size={TAB_ICON_SIZE} />
              General
            </TabsTrigger>
            {showEmailManagement && (
              <TabsTrigger value={SETTINGS_TAB.EMAIL} className="gap-2">
                <Mail size={TAB_ICON_SIZE} />
                Email Management
              </TabsTrigger>
            )}
            {showEmailManagement && (
              <TabsTrigger value={SETTINGS_TAB.PROFILE} className="gap-2">
                <UserRound size={TAB_ICON_SIZE} />
                Profile Settings
              </TabsTrigger>
            )}
          </TabsList>
          <TabsContent value={SETTINGS_TAB.GENERAL} className="pt-6">
            <section>
              <Heading as="h2" size="5" mb="3">
                Appearance
              </Heading>
              <ThemePreferenceControl />
            </section>
            <hr className={SECTION_DIVIDER_CLASSES} />
            <section>
              <Heading as="h2" size="5" mb="3">
                Keyboard Shortcuts
              </Heading>
              <div className="prose prose-sm dark:prose-invert max-w-none">
                {/* The section header above replaces the markdown's own title, which the hold-? overlay still shows. */}
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  disallowedElements={['h1']}
                >
                  {KEYBOARD_SHORTCUTS_MARKDOWN}
                </ReactMarkdown>
              </div>
            </section>
            {session && (
              <>
                <hr className={SECTION_DIVIDER_CLASSES} />
                <section>
                  <Heading as="h2" size="5" mb="3">
                    Account
                  </Heading>
                  <SignOutButton onClick={() => signOut()} />
                </section>
              </>
            )}
          </TabsContent>
          {showEmailManagement && (
            <TabsContent value={SETTINGS_TAB.EMAIL} className="pt-6">
              <section>
                <Heading as="h2" size="5" mb="3">
                  Email Signature
                </Heading>
                <EmailManagement
                  onOpenProfileSettings={() => setTab(SETTINGS_TAB.PROFILE)}
                />
              </section>
            </TabsContent>
          )}
          {showEmailManagement && (
            <TabsContent value={SETTINGS_TAB.PROFILE} className="pt-6">
              <ProfileSettings />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
