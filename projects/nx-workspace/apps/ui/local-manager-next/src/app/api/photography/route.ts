import { preparePhotoFiles } from '../../../lib/prepare-photo-files';
import { PHOTOGRAPHY_FOLDER } from '../cms/cms.server';
import { createCmsHandlers } from '../cms/cms.handlers';

export const runtime = 'nodejs';

export const { GET, POST, DELETE } = createCmsHandlers({
  scope: PHOTOGRAPHY_FOLDER,
  prepareFiles: preparePhotoFiles,
});
