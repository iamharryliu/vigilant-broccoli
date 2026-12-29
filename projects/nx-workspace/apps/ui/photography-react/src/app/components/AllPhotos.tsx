import { useState } from 'react';
import {
  ImageCarouselDialog,
  MasonryLayout,
} from '@vigilant-broccoli/react-lib-media';
import { photoUrl } from '../../lib/photography.api';
import { Album } from '../../lib/photography.types';
import { useTranslation } from '../i18n';

export const AllPhotos = ({ albums }: { albums: Album[] }) => {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const photos = albums.flatMap(({ title, photos }) =>
    photos.map(({ path }) => ({ url: photoUrl(path), title })),
  );

  return (
    <>
      <MasonryLayout
        items={photos.map(({ url, title }, index) => ({
          id: url,
          imageUrl: url,
          label: t('ALBUM.OPEN_PHOTO', { number: index + 1, name: title }),
          onSelect: () => setOpenIndex(index),
        }))}
      />
      <ImageCarouselDialog
        images={photos.map(({ url }) => url)}
        initialIndex={openIndex ?? 0}
        open={openIndex !== null}
        onOpenChange={open => {
          if (!open) setOpenIndex(null);
        }}
        alt={t('SITE.NAME')}
      />
    </>
  );
};
