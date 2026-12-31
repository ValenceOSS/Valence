import { nameKey } from "@ValenceServer/music/nameKey";

// oxlint-disable-next-line valence/no-hard-coded-strings -- stored as an artist's name and matched against file tags
const VARIOUS_ARTISTS = "Various Artists";

const VARIOUS_ARTISTS_MUSICBRAINZ_ID = "89ad4ac3-39f7-470e-963a-56509c546377";

const SPELLINGS = new Set(["variousartists", "variousartist", "various", "va"]);

/**
 * Whether an artist credit stands for many artists rather than one act, the way a compilation is
 * credited: "Various Artists", "Various", "VA", "V.A.", "<Various Artists>", or any name tagged
 * with MusicBrainz's own id for it.
 *
 * @param name - The credit as it was tagged.
 * @param musicbrainzId - The MusicBrainz artist id tagged with it, if any.
 * @returns Whether the credit is a compilation's.
 */
const isVariousArtists = (name: string, musicbrainzId: string | null): boolean =>
  musicbrainzId === VARIOUS_ARTISTS_MUSICBRAINZ_ID ||
  SPELLINGS.has(nameKey(name).replace(/[^\p{L}\p{N}]/gu, ""));

export { isVariousArtists, VARIOUS_ARTISTS, VARIOUS_ARTISTS_MUSICBRAINZ_ID };
