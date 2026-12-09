type LookedUpPicture = 'ready' | 'looking' | 'missing';

/**
 * Asks after a picture the server finds on another site, without being kept waiting while it
 * looks: the server says it is ready (and the picture comes with the answer, to be kept by the
 * browser for the page to draw), that it is still looking, or that there is none.
 *
 * @param src - The picture's address.
 * @returns How it stands.
 */
const readLookedUpPicture = async (src: string): Promise<LookedUpPicture> => {
  const answer = await fetch(src, {
    headers: { prefer: 'respond-async' },
    credentials: 'same-origin',
  }).catch(() => null);

  if (answer === null || answer.status === 202 || answer.status === 429) {
    return 'looking';
  }

  if (!answer.ok) {
    return 'missing';
  }

  await answer.arrayBuffer().catch(() => undefined);

  return 'ready';
};

export type { LookedUpPicture };

export { readLookedUpPicture };
