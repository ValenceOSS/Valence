import { APPLE_ID_PREFIX } from '@ValenceServer/requests/apple/APPLE_ID_PREFIX';
import { DEEZER_ID_PREFIX } from '@ValenceServer/requests/catalogue/DEEZER_ID_PREFIX';

/**
 * Whether a music title is known only from a chart, by its name, rather than by its MusicBrainz id.
 *
 * @param id - The id it was listed under.
 * @returns Whether it came from Deezer's or Apple's charts.
 */
const isNamedTitleId = (id: string): boolean =>
  id.startsWith(DEEZER_ID_PREFIX) || id.startsWith(APPLE_ID_PREFIX);

export { isNamedTitleId };
