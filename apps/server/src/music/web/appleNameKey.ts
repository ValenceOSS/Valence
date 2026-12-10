import { nameKey } from '@ValenceServer/music/nameKey';

const DASHES = /[‐-―−]/gu;

/**
 * An artist's name as compared with Apple Music's spelling of it: as the library compares names,
 * and with every kind of dash read as a hyphen, since MusicBrainz writes "alt‐J" with a hyphen of
 * its own where Apple types a plain one.
 *
 * @param name - The name.
 * @returns What it is compared by.
 */
const appleNameKey = (name: string): string => nameKey(name.replace(DASHES, '-'));

export { appleNameKey };
