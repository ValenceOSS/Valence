type Reach = (
  url: string,
  init: { headers: Record<string, string>; redirect: 'manual'; signal: AbortSignal },
) => Promise<Response>;

type ReleaseLink = { kind: 'magnet'; url: string } | { kind: 'answer'; response: Response };

const REDIRECTS = new Set([301, 302, 303, 307, 308]);

const MOST_REDIRECTS = 5;

/**
 * Asks for a release's file, following the indexer's redirects one at a time as Sonarr does, so a
 * redirect to a magnet link is handed back as that link rather than asked for. Prowlarr answers
 * that way for every tracker whose releases are magnet links.
 *
 * @param reach - What asks for an address, without following its redirects.
 * @param url - The release's link.
 * @param signal - What gives up on it.
 * @param onRedirect - What hears where each redirect leads, so a failure can say where it was.
 * @returns The magnet link it led to, or the answer at the end of its redirects.
 */
const fetchReleaseLink = async (
  reach: Reach,
  url: string,
  signal: AbortSignal,
  onRedirect: (to: URL) => void = () => undefined,
): Promise<ReleaseLink> => {
  let current = url;

  for (let hop = 0; hop <= MOST_REDIRECTS; hop += 1) {
    const response = await reach(current, { headers: {}, redirect: 'manual', signal });
    const location = response.headers.get('location');

    if (location === null || !REDIRECTS.has(response.status)) {
      return { kind: 'answer', response };
    }

    await response.body?.cancel().catch(() => undefined);

    if (location.toLowerCase().startsWith('magnet:')) {
      return { kind: 'magnet', url: location };
    }

    current = new URL(location, current).toString();
    onRedirect(new URL(current));
  }

  throw new Error('That went through too many redirects');
};

export type { ReleaseLink };

export { fetchReleaseLink };
