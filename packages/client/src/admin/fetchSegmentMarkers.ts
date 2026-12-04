import { readFromServer } from '@ValenceClient/query/readFromServer';
import { SegmentMarkerListSchema } from '@ValenceContracts/schemas/SegmentMarker';
import type { SegmentMarker } from '@ValenceContracts/schemas/SegmentMarker';

/**
 * Reads, for each kind of stretch of a file, what detection found, where it found it, and what an
 * administrator set over it by hand.
 *
 * @param mediaId - The file.
 * @returns One marker for every kind of stretch.
 */
const fetchSegmentMarkers = async (mediaId: string): Promise<SegmentMarker[]> =>
  (await readFromServer(`/api/media/${mediaId}/segments/markers`, SegmentMarkerListSchema)).markers;

export { fetchSegmentMarkers };
