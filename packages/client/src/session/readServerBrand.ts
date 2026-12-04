import { AppearanceSchema } from '@ValenceContracts/schemas/Roundness';
import type { ServerBrand } from '@ValenceClient/session/ServerBrand';

const ALLOW_MS = 4000;

/**
 * Asks a server how it presents itself to anybody, before anybody is signed in: its brand's name
 * and logo, never its machine's name, which it does not tell people it does not know.
 *
 * @param address - Where the server is.
 * @param fetcher - How the request is sent, which a test or another process replaces.
 * @returns Its brand, with nothing for a name or logo it has none of and the logo's full address,
 *   or nothing at all where it could not be asked.
 */
const readServerBrand = async (
  address: string,
  fetcher: typeof fetch = fetch,
): Promise<ServerBrand | null> => {
  const root = address.replace(/\/+$/u, '');

  try {
    const answered = await fetcher(`${root}/api/appearance`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(ALLOW_MS),
    });

    if (!answered.ok) {
      return null;
    }

    const read = AppearanceSchema.safeParse(await answered.json());

    if (!read.success) {
      return null;
    }

    const { logo } = read.data.brand;

    return {
      name: read.data.brand.name,
      logo: logo === null || !logo.startsWith('/') ? logo : `${root}${logo}`,
    };
  } catch {
    return null;
  }
};

export { readServerBrand };
