import { Breadcrumb } from './Breadcrumb';
import { SearchButton } from './SearchButton';
import { usePageTitle } from '../use-page-title';
import { STICKY_HEADER_CLASS } from '../consts/layout';

interface PageHeaderProps {
  title: string;
  route?: string;
}

export function PageHeader({ title, route }: PageHeaderProps) {
  usePageTitle(title);

  return (
    <header className={STICKY_HEADER_CLASS}>
      <Breadcrumb current={title} route={route} />
      <SearchButton />
    </header>
  );
}
