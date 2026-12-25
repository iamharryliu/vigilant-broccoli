'use client';

import { SIDEBAR_ROUTE } from '../../app.const';
import { CmsExplorer } from '../../components/cms-explorer.component';
import { API_ENDPOINTS } from '../../constants/api-endpoints';
import { usePageTitle } from '../../use-page-title';

const ROOT_LABEL = 'R2';

export default function Page() {
  usePageTitle(SIDEBAR_ROUTE.CMS.title);
  return (
    <CmsExplorer
      rootLabel={ROOT_LABEL}
      endpoint={API_ENDPOINTS.CMS}
      fileEndpoint={API_ENDPOINTS.CMS_FILE}
      folderEndpoint={API_ENDPOINTS.CMS_FOLDER}
    />
  );
}
