import {
  Gamepad2,
  Activity,
  Bot,
  ChartColumn,
  FileText,
  GitPullRequest,
  GitPullRequestArrow,
  Globe,
  Layers,
  LayoutGrid,
  Library,
  Network,
  Play,
  ScrollText,
  Server,
} from 'lucide-react';
import { BroccoliIcon } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { CardLink } from '../components/CardLink';
import { CardGrid } from '../components/CardGrid';
import { SectionHeading } from '../components/SectionHeading';
import { SearchButton } from '../components/SearchButton';
import { StickyHeader } from '../components/StickyHeader';
import { DockerIcon, GithubIcon, NpmIcon } from '../components/BrandIcons';
import { usePageTitle } from '../use-page-title';
import { PAGE_CLASS } from '../consts/layout';
import { REPO_URL } from '../consts/repo';
import {
  TECHNICAL_OVERVIEW_ROUTE,
  CHANGELOG_ROUTE,
  GAMES_ROUTE,
  LIBS_ROUTE,
  PROJECT_GRAPH_ROUTE,
} from '../consts/routes';

const ICON_CLASS = 'h-5 w-5 shrink-0';
const PULL_REQUESTS_URL = `${REPO_URL}/pulls`;
const ACTIONS_URL = `${REPO_URL}/actions`;

export function HomePage() {
  const { t } = useTranslation();
  usePageTitle(t('HOME.PAGE_TITLE'));

  return (
    <main className={PAGE_CLASS}>
      <StickyHeader>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          {t('HOME.TITLE')}
          <BroccoliIcon size={32} aria-hidden />
        </h1>
        <SearchButton />
      </StickyHeader>

      <section className="mb-8">
        <SectionHeading>{t('HOME.SECTION_REPOSITORY')}</SectionHeading>
        <CardGrid>
          <li>
            <CardLink
              route
              href="/github/vigilant-broccoli"
              title={t('HOME.README.TITLE')}
              description={t('HOME.README.DESCRIPTION')}
              icon={<FileText className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href={TECHNICAL_OVERVIEW_ROUTE}
              title={t('HOME.TECHNICAL_OVERVIEW.TITLE')}
              description={t('HOME.TECHNICAL_OVERVIEW.DESCRIPTION')}
              icon={<Layers className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href={CHANGELOG_ROUTE}
              title={t('HOME.CHANGELOG.TITLE')}
              description={t('HOME.CHANGELOG.DESCRIPTION')}
              icon={<ScrollText className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href={PROJECT_GRAPH_ROUTE}
              title={t('HOME.PROJECT_GRAPH.TITLE')}
              description={t('HOME.PROJECT_GRAPH.DESCRIPTION')}
              icon={<Network className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              href="https://context.vigilant-broccoli.app/"
              title={t('HOME.CLAUDE_CONTEXT.TITLE')}
              description={t('HOME.CLAUDE_CONTEXT.DESCRIPTION')}
              icon={<Bot className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href="/repo-timeline"
              title={t('HOME.REPO_TIMELINE.TITLE')}
              description={t('HOME.REPO_TIMELINE.DESCRIPTION')}
              icon={<ChartColumn className={ICON_CLASS} />}
            />
          </li>
        </CardGrid>
      </section>

      <section className="mb-8">
        <SectionHeading>{t('HOME.SECTION_MONITORING')}</SectionHeading>
        <CardGrid>
          <li>
            <CardLink
              route
              href="/status"
              title={t('HOME.STATUS.TITLE')}
              description={t('HOME.STATUS.DESCRIPTION')}
              icon={<Activity className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              href={PULL_REQUESTS_URL}
              title={t('HOME.PULL_REQUESTS.TITLE')}
              description={t('HOME.PULL_REQUESTS.DESCRIPTION')}
              icon={<GitPullRequest className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              href={ACTIONS_URL}
              title={t('HOME.ACTIONS.TITLE')}
              description={t('HOME.ACTIONS.DESCRIPTION')}
              icon={<Play className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href="/deployments"
              title={t('HOME.DEPLOYMENTS.TITLE')}
              description={t('HOME.DEPLOYMENTS.DESCRIPTION')}
              icon={<GitPullRequestArrow className={ICON_CLASS} />}
            />
          </li>
        </CardGrid>
      </section>

      <section className="mb-8">
        <SectionHeading>{t('HOME.SECTION_PACKAGES_IMAGES')}</SectionHeading>
        <CardGrid>
          <li>
            <CardLink
              route
              href="/github"
              title={t('HOME.GITHUB.TITLE')}
              description={t('HOME.GITHUB.DESCRIPTION')}
              icon={<GithubIcon />}
            />
          </li>
          <li>
            <CardLink
              route
              href="/docker"
              title={t('HOME.DOCKER_HUB.TITLE')}
              description={t('HOME.DOCKER_HUB.DESCRIPTION')}
              icon={<DockerIcon />}
            />
          </li>
          <li>
            <CardLink
              route
              href="/npm"
              title={t('HOME.NPM.TITLE')}
              description={t('HOME.NPM.DESCRIPTION')}
              icon={<NpmIcon />}
            />
          </li>
          <li>
            <CardLink
              route
              href={LIBS_ROUTE}
              title={t('HOME.LIBS.TITLE')}
              description={t('HOME.LIBS.DESCRIPTION')}
              icon={<Library className={ICON_CLASS} />}
            />
          </li>
        </CardGrid>
      </section>

      <section>
        <SectionHeading>{t('HOME.SECTION_APPS_SERVICES')}</SectionHeading>
        <CardGrid>
          <li>
            <CardLink
              route
              href="/web-applications"
              title={t('HOME.WEB_APPLICATIONS.TITLE')}
              description={t('HOME.WEB_APPLICATIONS.DESCRIPTION')}
              icon={<Globe className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href={GAMES_ROUTE}
              title={t('GAMES_PAGE.TITLE')}
              description={t('GAMES_PAGE.DESCRIPTION')}
              icon={<Gamepad2 className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              href="https://components.vigilant-broccoli.app/"
              title={t('HOME.UI.TITLE')}
              description={t('HOME.UI.DESCRIPTION')}
              icon={<LayoutGrid className={ICON_CLASS} />}
            />
          </li>
          <li>
            <CardLink
              route
              href="/api-services"
              title={t('HOME.API_SERVICES.TITLE')}
              description={t('HOME.API_SERVICES.DESCRIPTION')}
              icon={<Server className={ICON_CLASS} />}
            />
          </li>
        </CardGrid>
      </section>
    </main>
  );
}
