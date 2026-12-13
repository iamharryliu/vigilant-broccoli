import { useEffect, useState } from 'react';
import { fetchAlbums } from '../../lib/photography.api';
import { PHOTOGRAPHY_STATE } from '../../lib/photography.consts';
import { DEMO_ALBUMS, IS_DEMO } from '../../lib/photography.demo';
import { Album, PhotographyState } from '../../lib/photography.types';

export const useAlbums = () => {
  const [state, setState] = useState<PhotographyState>(
    IS_DEMO ? PHOTOGRAPHY_STATE.READY : PHOTOGRAPHY_STATE.LOADING,
  );
  const [albums, setAlbums] = useState<Album[]>(IS_DEMO ? DEMO_ALBUMS : []);

  useEffect(() => {
    if (IS_DEMO) return;
    const controller = new AbortController();
    fetchAlbums(controller.signal)
      .then(loaded => {
        setAlbums(loaded);
        setState(PHOTOGRAPHY_STATE.READY);
      })
      .catch(() => {
        if (!controller.signal.aborted) setState(PHOTOGRAPHY_STATE.ERROR);
      });
    return () => controller.abort();
  }, []);

  return { state, albums };
};
