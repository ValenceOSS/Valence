const ALLOW_MS = 4000;

/**
 * Reads a response's body as it arrives, giving up as soon as it is more than a picture of its kind
 * may be, so a server sending far more than it said is never held whole.
 *
 * @param answered - The response.
 * @param mostBytes - The most it may be.
 * @returns What it held, or nothing where it was too large or had no body.
 */
const readUpTo = async (answered: Response, mostBytes: number): Promise<Buffer | null> => {
  const reader = answered.body?.getReader();

  if (reader === undefined) {
    return null;
  }

  const pieces: Uint8Array[] = [];
  let read = 0;

  for (;;) {
    const piece = await reader.read();

    if (piece.done) {
      return Buffer.concat(pieces);
    }

    read += piece.value.byteLength;

    if (read > mostBytes) {
      await reader.cancel().catch(() => undefined);

      return null;
    }

    pieces.push(piece.value);
  }
};

/**
 * Reads a picture a server keeps, such as its logo, into an address the window can draw without
 * asking the server itself, since the window draws pictures only from secure addresses or from
 * itself, and a server on the home network is usually neither.
 *
 * @param picture - Where the picture is.
 * @param mostBytes - The most the server would keep for a picture of its kind.
 * @param fetcher - How it is read, which the main process does through the network stack.
 * @returns The picture as a `data:` address, or nothing where it could not be read, is not a
 *   picture, or is larger than a server would keep, which is known before it is all read.
 */
const pictureAsADataAddress = async (
  picture: string,
  mostBytes: number,
  fetcher: (address: string, init: RequestInit) => Promise<Response>,
): Promise<string | null> => {
  try {
    const answered = await fetcher(picture, { signal: AbortSignal.timeout(ALLOW_MS) });
    const kind = answered.headers.get('content-type') ?? '';

    const said = Number(answered.headers.get('content-length') ?? Number.NaN);

    if (!answered.ok || !kind.startsWith('image/') || said > mostBytes) {
      return null;
    }

    const bytes = await readUpTo(answered, mostBytes);

    return bytes === null
      ? null
      : `data:${kind.split(';')[0] ?? kind};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
};

export { pictureAsADataAddress };
