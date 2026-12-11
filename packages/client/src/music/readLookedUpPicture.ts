type LookedUpPicture = 'ready' | 'looking' | 'missing';

type LookedUpAsking = {
  headers?: Readonly<Record<string, string>>;
  isPictureWanted?: boolean;
};

/**
 * Asks after a picture the server finds on another site, without being kept waiting while it
 * looks: the server says it is ready, that it is still looking, or that there is none. A browser
 * takes the picture with the answer, to be kept for the page to draw; an app that loads pictures
 * its own way asks only whether it is ready, with a request that carries no picture back even from
 * a server that would otherwise send it, so it is not fetched twice, and where it cannot reach
 * the server at all lets its own loader try, which may hold the picture already. Only the server
 * saying it has none is taken as none: a refusal or a fault while it restarts is asked again.
 *
 * @param src - The picture's address.
 * @param asking - Headers to sign the asking with, and whether the picture should come with the
 *   answer, as it does unless told otherwise.
 * @returns How it stands.
 */
const readLookedUpPicture = async (
  src: string,
  { headers = {}, isPictureWanted = true }: LookedUpAsking = {},
): Promise<LookedUpPicture> => {
  const answer = await fetch(src, {
    method: isPictureWanted ? 'GET' : 'HEAD',
    headers: {
      ...headers,
      prefer: isPictureWanted ? 'respond-async' : 'respond-async, return=minimal',
    },
    credentials: 'same-origin',
  }).catch(() => null);

  if (answer === null) {
    return isPictureWanted ? 'looking' : 'ready';
  }

  if (answer.status === 404 || answer.status === 410) {
    return 'missing';
  }

  if (!answer.ok || answer.status === 202) {
    return 'looking';
  }

  if (isPictureWanted) {
    await answer.arrayBuffer().catch(() => undefined);
  }

  return 'ready';
};

export type { LookedUpAsking, LookedUpPicture };

export { readLookedUpPicture };
