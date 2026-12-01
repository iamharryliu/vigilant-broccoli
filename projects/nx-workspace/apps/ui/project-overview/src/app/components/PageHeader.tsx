import { Breadcrumb } from './Breadcrumb';
import { SearchButton } from './SearchButton';
import { usePageTitle } from '../use-page-title';

interface PageHeaderProps {
  title: string;
  route?: string;
}

export function PageHeader({ title, route }: PageHeaderProps) {
  usePageTitle(title);

  return (
    <header className="mb-3 flex items-center sm:mb-6 justify-between gap-2">
      <Breadcrumb current={title} route={route} />
      <SearchButton />
    </header>
  );
}
