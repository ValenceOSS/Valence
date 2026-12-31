import type { MusicAlbum, MusicTrack } from "@ValenceContracts/schemas/Music";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { t } from "@ValenceI18n/t";
import type { ShelfItem } from "@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types";

/**
 * An album's tracks as the rows it opens to on the media shelf, as a series opens to its episodes:
 * each numbered, disc first where the album has more than one, with how long it is and what it is
 * in, and no cover, since the album's row has it. Until the tracks are read, one row says so.
 *
 * @param album - The album.
 * @param tracks - Its tracks, or nothing while they are being read.
 * @returns The rows.
 */
const trackRowsOf = (album: MusicAlbum, tracks: readonly MusicTrack[] | null): ShelfItem[] => {
  const blank = {
    year: null,
    cover: null,
    isSquare: true,
    sizeBytes: null,
    addedAt: album.addedAt,
    onCorrect: null,
    place: null,
  };

  if (tracks === null) {
    return [{ ...blank, id: `${album.id}:reading`, name: t("common.loading"), detail: "" }];
  }

  const discs = new Set(tracks.map((track) => track.discNumber ?? 1));

  return tracks.map((track) => ({
    ...blank,
    id: track.id,
    name: track.title,
    detail: [formatDuration(track.durationSeconds), track.codec.toUpperCase()].join(" · "),
    ...(track.trackNumber === null
      ? {}
      : {
          number:
            discs.size > 1
              ? `${(track.discNumber ?? 1).toString()}-${track.trackNumber.toString().padStart(2, "0")}`
              : track.trackNumber.toString(),
        }),
  }));
};

export { trackRowsOf };
