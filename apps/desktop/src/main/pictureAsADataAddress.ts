import { PICTURE_LIMITS } from '@ValenceContracts/constants/PICTURE_LIMITS';

const ALLOW_MS = 4000;

/**
 * Reads a server's logo into an address the window can draw without asking the server itself,
 * since the window draws pictures only from secure addresses or from itself, and a server on the
 * home network is usually neither.
 *
 * @param logo - Where the logo is.
 * @param fetcher - How it is read, which the main process does through the network stack.
 * @returns The logo as a `data:` address, or nothing where it could not be read, is not a picture,
 *   or is larger than a server would keep as its logo.
 */
const logoAsADataAddress = async (
  logo: string,
  fetcher: (address: string, init: RequestInit) => Promise<Response>,
): Promise<string | null> => {
  try {
    const answered = await fetcher(logo, { signal: AbortSignal.timeout(ALLOW_MS) });
    const kind = answered.headers.get('content-type') ?? '';

    if (!answered.ok || !kind.startsWith('image/')) {
      return null;
    }

    const bytes = Buffer.from(await answered.arrayBuffer());

    return bytes.length > PICTURE_LIMITS.brandLogo.mostBytes
      ? null
      : `data:${kind.split(';')[0] ?? kind};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
};

export { logoAsADataAddress };
