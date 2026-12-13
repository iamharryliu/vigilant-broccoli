import {
  Input,
  SettingsGroup,
  SettingsRow,
  Text,
  ThemePreferenceControl,
} from '@vigilant-broccoli/react-lib';
import { useState } from 'react';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

export const SettingsGroupDemo = () => {
  const { t } = useTranslation();
  const [name, setName] = useState('Harry');
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <DemoSection title={t('DEMO_SECTION.SETTINGS_GROUP.VALUES')}>
        <SettingsGroup>
          <SettingsRow label="Email">
            <Text size="2">harry@example.com</Text>
          </SettingsRow>
          <SettingsRow label="User ID">
            <Text size="2" className="font-mono text-xs">
              3f2a9c1e-7b4d-4e0a-9c55-0d1e2f3a4b5c
            </Text>
          </SettingsRow>
        </SettingsGroup>
      </DemoSection>
      <DemoSection title={t('DEMO_SECTION.SETTINGS_GROUP.CONTROLS')}>
        <SettingsGroup>
          <SettingsRow
            label="Display Name"
            hint={name ? 'Saved' : undefined}
            description="Shown to the other members of your homes."
          >
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              className="h-8 w-44 min-w-0 px-2 sm:w-56"
            />
          </SettingsRow>
          <SettingsRow label="Theme">
            <ThemePreferenceControl label="Theme" />
          </SettingsRow>
        </SettingsGroup>
      </DemoSection>
    </div>
  );
};
