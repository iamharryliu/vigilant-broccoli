import { useState } from 'react';
import { ThemeProvider } from '@vigilant-broccoli/react-lib';
import {
  ALBUM_VIEW,
  GalleryView,
  PHOTOGRAPHY_STATE,
} from '../lib/photography.consts';
import { Album, PhotographyState } from '../lib/photography.types';
import { AlbumList } from './components/AlbumList';
import { AlbumView } from './components/AlbumView';
import { DemoNotice } from './components/DemoNotice';
import { ViewSwitcher } from './components/ViewSwitcher';
import { useAlbums } from './hooks/useAlbums';
import { usePathSlug } from './hooks/usePathSlug';
import { usePageTitle } from './hooks/usePageTitle';
import { I18nProvider, useTranslation } from './i18n';

const THEME_STORAGE_KEY = 'photography-theme';

const AlbumIndex = ({
  state,
  albums,
  missingSlug,
  onNavigate,
}: {
  state: PhotographyState;
  albums: Album[];
  missingSlug: boolean;
  onNavigate: (path: string) => void;
}) => {
  const { t } = useTranslation();
  const [view, setView] = useState<GalleryView>(ALBUM_VIEW.FLAT);
  usePageTitle(t('ALBUMS.TITLE'));

  return (
    <section className="flex flex-col gap-6">
      {missingSlug && (
        <p className="text-muted-foreground">{t('ALBUM.NOT_FOUND')}</p>
      )}
      {/* Keyed on the view so each switch remounts and replays the fade-in. */}
      <div key={view} className="view-fade-in">
        <AlbumList
          state={state}
          albums={albums}
          view={view}
          onNavigate={onNavigate}
        />
      </div>
      <ViewSwitcher value={view} onChange={setView} />
    </section>
  );
};

const Albums = () => {
  const { state, albums } = useAlbums();
  const { slug, navigate } = usePathSlug();
  const album = albums.find(candidate => candidate.slug === slug);

  if (slug && album) return <AlbumView album={album} onNavigate={navigate} />;
  return (
    <AlbumIndex
      state={state}
      albums={albums}
      missingSlug={Boolean(slug) && state === PHOTOGRAPHY_STATE.READY}
      onNavigate={navigate}
    />
  );
};

export const App = () => (
  <I18nProvider>
    <ThemeProvider storageKey={THEME_STORAGE_KEY}>
      <main className="mx-auto w-full max-w-5xl px-4 py-8 text-foreground">
        <DemoNotice />
        <Albums />
      </main>
    </ThemeProvider>
  </I18nProvider>
);

export default App;
