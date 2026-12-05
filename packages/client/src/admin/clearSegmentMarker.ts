import { changeOnServer } from '@ValenceClient/query/changeOnServer';
import { SegmentMarkerListSchema } from '@ValenceContracts/schemas/SegmentMarker';
import type { SegmentKind } from '@ValenceContracts/schemas/MediaSegment';
import type { SegmentMarkerList } from '@ValenceContracts/schemas/SegmentMarker';
import { say } from '@ValenceI18n/say';

/**
 * Forgets what was set by hand for a kind of stretch of a file, or of every episode of its season,
 * so the player goes back to what detection found.
 *
 * @param mediaId - The file.
 * @param kind - The kind of stretch.
 * @param isWholeSeason - Whether every episode of the file's season goes back alike.
 * @returns The file's markers now, and how many files went back.
 * @throws With the server's words where it would not.
 */
const clearSegmentMarker = async (
  mediaId: string,
  kind: SegmentKind,
  isWholeSeason: boolean,
): Promise<SegmentMarkerList> =>
  SegmentMarkerListSchema.parse(
    await changeOnServer(
      `/api/media/${mediaId}/segments/markers/${kind}?wholeSeason=${isWholeSeason.toString()}`,
      { method: 'DELETE' },
      say('client.admin.markSegment.theMarkerCouldNotBeSaved'),
    ),
  );

export { clearSegmentMarker };
