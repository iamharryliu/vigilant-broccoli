import { useParams } from 'react-router-dom';
import { useTranslation } from '../i18n';
import { PARSE_KIND, ReadmePage } from '../components/ReadmePage';
import { toLibReadmePath, toLibSlug } from '../consts/libs';
import { REPO_URL, toRawGithubUrl, toRepoLinkBase } from '../consts/repo';
import { useGraphLibs } from '../use-graph-libs';

export function LibReadmePage() {
  const { t } = useTranslation();
  const { lib: slug } = useParams<{ lib: string }>();
  const libs = useGraphLibs();
  const lib = libs?.find(entry => toLibSlug(entry.name) === slug);
  const readmePath = lib && toLibReadmePath(lib);

  return (
    <ReadmePage
      title={lib ? lib.name : t('LIBS_PAGE.TITLE')}
      source={
        readmePath
          ? { url: toRawGithubUrl(readmePath), parseKind: PARSE_KIND.TEXT }
          : null
      }
      repoLinkBase={readmePath ? toRepoLinkBase(readmePath) : undefined}
      externalHref={
        readmePath ? `${REPO_URL}/blob/main/${readmePath}` : undefined
      }
      externalLabel={t('README_PAGE.VIEW_ON_GITHUB')}
      notFoundMessage={libs ? t('README_PAGE.NOT_FOUND') : undefined}
    />
  );
}
