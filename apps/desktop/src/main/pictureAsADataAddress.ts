const ALLOW_MS = 4000;

/**
 * Reads a picture a server keeps, such as its logo, into an address the window can draw without
 * asking the server itself, since the window draws pictures only from secure addresses or from
 * itself, and a server on the home network is usually neither.
 *
 * @param picture - Where the picture is.
 * @param mostBytes - The most the server would keep for a picture of its kind.
 * @param fetcher - How it is read, which the main process does through the network stack.
 * @returns The picture as a `data:` address, or nothing where it could not be read, is not a
 *   picture, or is larger than a server would keep.
 */
const pictureAsADataAddress = async (
  picture: string,
  mostBytes: number,
  fetcher: (address: string, init: RequestInit) => Promise<Response>,
): Promise<string | null> => {
  try {
    const answered = await fetcher(picture, { signal: AbortSignal.timeout(ALLOW_MS) });
    const kind = answered.headers.get('content-type') ?? '';

    if (!answered.ok || !kind.startsWith('image/')) {
      return null;
    }

    const bytes = Buffer.from(await answered.arrayBuffer());

    return bytes.length > mostBytes
      ? null
      : `data:${kind.split(';')[0] ?? kind};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
};

export { pictureAsADataAddress };
