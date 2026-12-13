import {
  TABS_VARIANT,
  Tabs,
  TabsVariant,
  TabsList,
  TabsTrigger,
  TabsContent,
  Text,
} from '@vigilant-broccoli/react-lib';
import { DemoSection } from './DemoSection';

const TAB = {
  ACCOUNT: 'account',
  PASSWORD: 'password',
  SETTINGS: 'settings',
} as const;

const TabSet = ({ variant }: { variant: TabsVariant }) => (
  <Tabs defaultValue={TAB.ACCOUNT} variant={variant}>
    <TabsList>
      <TabsTrigger value={TAB.ACCOUNT}>Account</TabsTrigger>
      <TabsTrigger value={TAB.PASSWORD}>Password</TabsTrigger>
      <TabsTrigger value={TAB.SETTINGS}>Settings</TabsTrigger>
    </TabsList>
    <TabsContent value={TAB.ACCOUNT}>
      <Text size="2" color="gray">
        Manage your account details and preferences.
      </Text>
    </TabsContent>
    <TabsContent value={TAB.PASSWORD}>
      <Text size="2" color="gray">
        Change your password and security settings.
      </Text>
    </TabsContent>
    <TabsContent value={TAB.SETTINGS}>
      <Text size="2" color="gray">
        Configure application settings and notifications.
      </Text>
    </TabsContent>
  </Tabs>
);

export const TabsDemo = () => (
  <div className="flex flex-col gap-8">
    <DemoSection title={`Variant: ${TABS_VARIANT.TOGGLE} (default)`}>
      <TabSet variant={TABS_VARIANT.TOGGLE} />
    </DemoSection>
    <DemoSection title={`Variant: ${TABS_VARIANT.UNDERLINE}`}>
      <TabSet variant={TABS_VARIANT.UNDERLINE} />
    </DemoSection>
  </div>
);
