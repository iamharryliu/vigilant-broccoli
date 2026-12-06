import { ComponentType } from 'react';
import {
  Calendar,
  Wrench,
  Settings,
  LayoutList,
  MapPin,
  UtensilsCrossed,
  PackageSearch,
  FlaskConical,
  Home,
  PartyPopper,
  ShieldCheck,
} from 'lucide-react';
import { ROUTES } from '../lib/routes';

export type NavLink = {
  label: string;
  href?: string;
  icon?: ComponentType<{ size?: number | string }>;
  children?: NavLink[];
};

export const IS_DEV = process.env.NODE_ENV !== 'production';

const DEV_SANDBOX_LINK: NavLink = {
  label: 'Dev Sandbox',
  icon: FlaskConical,
  children: [
    {
      label: 'Activity Planner',
      href: ROUTES.ACTIVITY_PLANNER,
      icon: PartyPopper,
    },
    {
      label: 'Lists',
      href: ROUTES.MASTER_LIST,
      icon: LayoutList,
      children: [
        { label: 'Master List', href: ROUTES.MASTER_LIST },
        { label: 'Household Rules', href: ROUTES.HOUSEHOLD_RULES },
      ],
    },
    {
      label: 'Utility',
      href: ROUTES.DOCS,
      icon: Wrench,
      children: [
        { label: 'Docs', href: ROUTES.DOCS },
        { label: 'Price Tracker', href: ROUTES.PRICE_TRACKER },
        { label: 'Receipt Tracker', href: ROUTES.RECEIPTS },
      ],
    },
    {
      label: 'Kitchen',
      href: ROUTES.RECIPES,
      icon: UtensilsCrossed,
      children: [
        { label: 'Recipes', href: ROUTES.RECIPES },
        { label: 'Kitchen Events', href: ROUTES.KITCHEN_EVENTS },
        { label: 'Kitchen Projects', href: ROUTES.KITCHEN_PROJECTS },
      ],
    },
    {
      label: 'Calendar',
      href: ROUTES.CALENDAR,
      icon: Calendar,
      children: [
        { label: 'Resources', href: ROUTES.RESOURCES },
        { label: 'Projects', href: ROUTES.PROJECTS },
      ],
    },
  ],
};

export const NAV_LINKS: NavLink[] = [
  { label: 'Home', href: ROUTES.HOME, icon: Home },
  { label: 'Storage Manager', href: ROUTES.WHERE_IS, icon: PackageSearch },
  {
    label: 'Kitchen Planner',
    href: ROUTES.KITCHEN_PLANNER,
    icon: UtensilsCrossed,
  },
  { label: 'Find Members', href: ROUTES.LOCATOR, icon: MapPin },
  ...(IS_DEV ? [DEV_SANDBOX_LINK] : []),
  { label: 'Home Settings', href: ROUTES.HOME_SETTINGS, icon: Settings },
];

// Appended to the sidebar only for app admins; see useIsAppAdmin.
export const ADMIN_LINK: NavLink = {
  label: 'Administration',
  href: ROUTES.ADMIN,
  icon: ShieldCheck,
};
