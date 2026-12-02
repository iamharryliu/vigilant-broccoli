import { useTranslation } from '../i18n';
import { PARSE_KIND, ReadmePage } from '../components/ReadmePage';
import { REPO_URL, toRawGithubUrl, toRepoLinkBase } from '../consts/repo';

const TECHNICAL_OVERVIEW_PATH = 'docs/technical-overview.md';

export function TechnicalOverviewPage() {
  const { t } = useTranslation();

  return (
    <ReadmePage
      title={t('TECHNICAL_OVERVIEW_PAGE.TITLE')}
      source={{
        url: toRawGithubUrl(TECHNICAL_OVERVIEW_PATH),
        parseKind: PARSE_KIND.TEXT,
      }}
      repoLinkBase={toRepoLinkBase(TECHNICAL_OVERVIEW_PATH)}
      externalHref={`${REPO_URL}/blob/main/${TECHNICAL_OVERVIEW_PATH}`}
      externalLabel={t('README_PAGE.VIEW_ON_GITHUB')}
    />
  );
}
