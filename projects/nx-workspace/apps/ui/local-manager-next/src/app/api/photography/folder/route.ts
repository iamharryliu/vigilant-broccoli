import { PHOTOGRAPHY_FOLDER } from '../../cms/cms.server';
import { createCmsFolderHandlers } from '../../cms/cms.handlers';

export const { DELETE } = createCmsFolderHandlers({
  scope: PHOTOGRAPHY_FOLDER,
});
