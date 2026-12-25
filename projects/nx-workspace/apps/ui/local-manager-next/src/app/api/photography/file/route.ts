import { PHOTOGRAPHY_FOLDER } from '../../cms/cms.server';
import { createCmsFileHandlers } from '../../cms/cms.handlers';

export const { GET } = createCmsFileHandlers({ scope: PHOTOGRAPHY_FOLDER });
