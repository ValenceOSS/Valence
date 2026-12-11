const MUSICBRAINZ = 'musicbrainz.org';

const WEB_SERVICE = '/ws/2/';

/**
 * Where a lookup addressed to musicbrainz.org's web service is asked of a MusicBrainz server of the
 * admin's own instead, the same path and query on that server.
 *
 * @param url - The lookup, addressed to musicbrainz.org.
 * @param server - The base address of the admin's own server, or nothing where there is none.
 * @returns The same lookup on that server, or nothing where it is not a MusicBrainz lookup or there
 *   is no server of their own.
 */
const mirroredMusicBrainzAddress = (url: string, server: string): string | null => {
  const base = server.trim().replace(/\/+$/u, '');

  if (base === '' || !URL.canParse(url) || !URL.canParse(base)) {
    return null;
  }

  const asked = new URL(url);

  return asked.host === MUSICBRAINZ && asked.pathname.startsWith(WEB_SERVICE)
    ? `${base}${asked.pathname}${asked.search}`
    : null;
};

export { mirroredMusicBrainzAddress };
