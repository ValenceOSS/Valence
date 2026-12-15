import type { MusicMixSummary } from '@ValenceContracts/schemas/MusicMix';
import { SHOWCASE_ALBUMS } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/SHOWCASE_ALBUMS';

/**
 * A mix the landing's still server has made, its cover drawn from the albums it leans on.
 *
 * @param kind - Which kind of mix it is.
 * @param title - What it is called.
 * @param detail - Who and what is in it.
 * @param albums - Which of the still albums, by place, its cover is drawn from.
 * @returns The mix.
 */
const aShowcaseMix = (
  kind: MusicMixSummary['kind'],
  title: string,
  detail: string,
  albums: readonly number[],
): MusicMixSummary => ({
  id: `${kind}-${title}`,
  kind,
  title,
  detail,
  trackCount: 50,
  coverAlbumIds: albums.flatMap((at) => SHOWCASE_ALBUMS[at]?.id ?? []),
  coverUrls: [],
  faces: [],
});

export { aShowcaseMix };
