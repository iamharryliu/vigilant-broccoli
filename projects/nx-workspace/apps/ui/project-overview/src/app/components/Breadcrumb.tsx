import { useLocation, useNavigate } from 'react-router-dom';
import { Breadcrumb as BreadcrumbNav } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { GAMES_ROUTE } from '../consts/routes';
import { getBreadcrumbAncestors } from '../consts/breadcrumbs';
import {
  isGamesHost,
  isCareerHost,
  isDeploymentsHost,
  isStatusHost,
  toProjectsUrl,
} from '../consts/hosts';

interface BreadcrumbProps {
  current: string;
  route?: string;
}

export function Breadcrumb({ current, route }: BreadcrumbProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const ancestors = getBreadcrumbAncestors(route ?? pathname);
  const onProjectsLinkHost = isStatusHost() || isDeploymentsHost();
  const onCareerHost = isCareerHost();

  return (
    <BreadcrumbNav
      current={current}
      ancestors={ancestors.map(crumb => {
        const crossHost =
          onProjectsLinkHost || (isGamesHost() && crumb.path !== GAMES_ROUTE);
        return {
          // The career host root is the career page, not the projects Home.
          label:
            onCareerHost && crumb.path === '/'
              ? t('CAREER_PAGE.TITLE')
              : t(crumb.labelKey),
          href: crossHost ? toProjectsUrl(crumb.path) : crumb.path,
          onSelect: crossHost ? undefined : () => navigate(crumb.path),
        };
      })}
    />
  );
}
