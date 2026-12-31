import type { MusicMixSummary } from "@ValenceContracts/schemas/MusicMix";
import type { Mix } from "@ValenceServer/music/mixes/Mix";

/**
 * A mix as it is listed, without its songs: how many it holds, how many of them are in the
 * library, and the faces and covers it is pictured by.
 *
 * @param mix - The mix as it was made.
 * @returns The mix as it is listed.
 */
const mixSummaryOf = ({
  trackIds,
  suggested = [],
  coverUrls = [],
  faces,
  ...mix
}: Mix): MusicMixSummary => ({
  ...mix,
  faces: faces.map((face) => ({ ...face, pictureUrl: face.pictureUrl ?? null })),
  coverUrls,
  trackCount: trackIds.length + suggested.length,
  ownedCount: trackIds.length,
});

export { mixSummaryOf };
