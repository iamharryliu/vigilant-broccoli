import { Album } from './photography.types';

// Set by `.env.demo` (`serve:demo`, `deploy:demo`): albums come from
// `DEMO_ALBUMS` and VB Express is never called.
export const IS_DEMO = import.meta.env.VITE_PHOTOGRAPHY_DEMO === 'true';

const DEMO_ALBUM_NAMES = [
  'Summer Trip',
  'City Nights',
  'Mountain Hikes',
  'Portraits',
  'Panoramas',
  'Street Food',
  'Coastline',
  'Winter Cabin',
  'Night Market',
  'Old Town',
  'Road Trip',
  'Garden',
  'Concerts',
  'Desert',
];
const DEMO_SIZES = [
  '1200/800',
  '800/1200',
  '1000/1000',
  '1600/900',
  '900/1600',
  '1600/600',
];
const DEMO_LATEST_UPLOAD = Date.UTC(2026, 5, 14);
const DEMO_ALBUM_GAP_MS = 23 * 24 * 60 * 60 * 1000;
const DEMO_MIN_PHOTOS = 6;
const DEMO_PHOTO_SPREAD = 18;

const toSlug = (name: string) => name.toLowerCase().replace(/\s+/g, '-');

// Picsum serves a stable random photo per seed.
export const DEMO_ALBUMS: Album[] = DEMO_ALBUM_NAMES.map((title, album) => {
  const slug = toSlug(title);
  const count = DEMO_MIN_PHOTOS + ((album * 7) % DEMO_PHOTO_SPREAD);
  return {
    slug,
    title,
    updatedAt: new Date(
      DEMO_LATEST_UPLOAD - album * DEMO_ALBUM_GAP_MS,
    ).toISOString(),
    photos: Array.from({ length: count }, (_, photo) => ({
      path: `https://picsum.photos/seed/${slug}-${photo}/${
        DEMO_SIZES[(album + photo) % DEMO_SIZES.length]
      }`,
    })),
  };
});
