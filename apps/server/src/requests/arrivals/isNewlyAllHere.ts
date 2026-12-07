import { isAllHere } from '@ValenceServer/requests/arrivals/isAllHere';
import type { MediaRequest } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Whether something arriving is what made a request whole, and so the moment to tell whoever asked:
 * a film, an album or a book whenever it arrives, and a series only where it was not all here
 * before, so episodes found after the rest — one given up on and put there by hand, say — do not
 * say it is ready a second time.
 *
 * @param before - The request before the arrival, or nothing where it could not be read.
 * @param after - The request as it stands now.
 * @returns Whether to say it is ready.
 */
const isNewlyAllHere = (
  before: Pick<MediaRequest, 'kind' | 'items'> | null,
  after: Pick<MediaRequest, 'kind' | 'items'>,
): boolean =>
  isAllHere(after) && (after.kind !== 'series' || before === null || !isAllHere(before));

export { isNewlyAllHere };
