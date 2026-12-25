'use client';

import { SIDEBAR_ROUTE } from '../../app.const';
import { CmsExplorer } from '../../components/cms-explorer.component';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import { usePageTitle } from '../../use-page-title';

const ROOT_LABEL = 'Albums';

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.PHOTOGRAPHY.title);
  return (
    <CmsExplorer
      rootLabel={ROOT_LABEL}
      endpoint={API_ENDPOINTS.PHOTOGRAPHY}
      fileEndpoint={API_ENDPOINTS.PHOTOGRAPHY_FILE}
      folderEndpoint={API_ENDPOINTS.PHOTOGRAPHY_FOLDER}
    />
  );
}
