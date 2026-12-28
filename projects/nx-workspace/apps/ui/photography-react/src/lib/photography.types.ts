import { PHOTOGRAPHY_STATE } from './photography.consts';

export type Photo = {
  path: string;
};

export type Album = {
  slug: string;
  title: string;
  // Newest upload; absent from older API deployments and empty without a bucket timestamp.
  updatedAt?: string;
  photos: Photo[];
};

export type PhotographyState =
  (typeof PHOTOGRAPHY_STATE)[keyof typeof PHOTOGRAPHY_STATE];
