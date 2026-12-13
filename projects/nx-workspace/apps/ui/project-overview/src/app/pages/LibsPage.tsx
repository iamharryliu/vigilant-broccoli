import { Library } from 'lucide-react';
import { useTranslation } from '../i18n';
import { CardListPage, CardListItem } from '../components/CardListPage';
import { toLibDescription, toLibSlug } from '../consts/libs';
import { toLibRoute } from '../consts/routes';
import { useGraphLibs } from '../use-graph-libs';

export function LibsPage() {
  const { t } = useTranslation();
  const libs = useGraphLibs();

  const items: CardListItem[] = (libs ?? []).map(lib => ({
    key: lib.name,
    route: true,
    href: toLibRoute(toLibSlug(lib.name)),
    title: lib.name,
    description: toLibDescription(lib),
    icon: <Library className="h-5 w-5 shrink-0" aria-hidden="true" />,
  }));

  return <CardListPage title={t('LIBS_PAGE.TITLE')} items={items} />;
}
