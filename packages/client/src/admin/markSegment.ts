import { changeOnServer } from '@ValenceClient/query/changeOnServer';
import { SegmentMarkerListSchema } from '@ValenceContracts/schemas/SegmentMarker';
import type { SegmentKind } from '@ValenceContracts/schemas/MediaSegment';
import type { SegmentMarkerList, SegmentSpan } from '@ValenceContracts/schemas/SegmentMarker';
import { say } from '@ValenceI18n/say';

/**
 * Sets by hand where a file's intro, recap, credits or preview runs, or that it has none, on the
 * file alone or on every episode of its season.
 *
 * @param mediaId - The file.
 * @param kind - The kind of stretch.
 * @param span - Where it runs, or null for none at all.
 * @param isWholeSeason - Whether every episode of the file's season is set alike.
 * @returns The file's markers now, and how many files were set.
 * @throws With the server's words where it would not set it.
 */
const markSegment = async (
  mediaId: string,
  kind: SegmentKind,
  span: SegmentSpan | null,
  isWholeSeason: boolean,
): Promise<SegmentMarkerList> =>
  SegmentMarkerListSchema.parse(
    await changeOnServer(
      `/api/media/${mediaId}/segments/markers/${kind}`,
      {
        method: 'PUT',
        json: {
          span:
            span === null ? null : { startSeconds: span.startSeconds, endSeconds: span.endSeconds },
          isWholeSeason,
        },
      },
      say('client.admin.markSegment.theMarkerCouldNotBeSaved'),
    ),
  );

export { markSegment };
