import { Breadcrumb } from './Breadcrumb';
import { SearchButton } from './SearchButton';
import { usePageTitle } from '../use-page-title';
import { StickyHeader } from './StickyHeader';

interface PageHeaderProps {
  title: string;
  route?: string;
}

export function PageHeader({ title, route }: PageHeaderProps) {
  usePageTitle(title);

  return (
    <StickyHeader>
      <Breadcrumb current={title} route={route} />
      <SearchButton />
    </StickyHeader>
  );
}
