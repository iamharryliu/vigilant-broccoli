'use client';

import { ActionCard } from './ActionCard';
import {
  ThemePreferenceControl,
  type ThemePreferenceLabels,
} from './ThemePreferenceControl';

export interface ThemeSettingCardProps {
  title: string;
  description?: string;
  labels?: ThemePreferenceLabels;
  className?: string;
}

// A settings row with the System/Light/Dark picker. The picker is not
// full-width, so each option shows its text label from `sm` up and is icon-only
// on mobile.
export const ThemeSettingCard = ({
  title,
  description,
  labels,
  className,
}: ThemeSettingCardProps) => (
  <ActionCard
    title={title}
    description={description}
    className={className}
    extraActions={<ThemePreferenceControl label={title} labels={labels} />}
  />
);
