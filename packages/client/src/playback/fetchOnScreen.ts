import { readFromServer } from '@ValenceClient/query/readFromServer';
import { OnScreenSchema } from '@ValenceContracts/schemas/OnScreen';
import type { OnScreen } from '@ValenceContracts/schemas/OnScreen';

/**
 * Reads who appears in a title and which songs play in it, and when.
 *
 * @param mediaId - The title being played.
 * @returns Its cast and songs, or none where the server has found none.
 */
const fetchOnScreen = (mediaId: string): Promise<OnScreen> =>
  readFromServer(`/api/media/${mediaId}/on-screen`, OnScreenSchema);

export { fetchOnScreen };
