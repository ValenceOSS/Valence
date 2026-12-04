/**
 * The address of an Xtream provider's server as Valence keeps it, from whatever an admin pasted: the
 * server itself, or one of its pages, such as a `get.php` playlist link with the account in it.
 * The page and anything after it are dropped, so the account never stays in the address.
 *
 * @param address - What was given.
 * @returns The server's address with no trailing slash, or nothing where it is no web address.
 */
const xtreamServerOf = (address: string): string | null => {
  try {
    const url = new URL(address.trim());

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }

    const path = url.pathname.replace(/\/[^/]*\.php$/u, '').replace(/\/+$/u, '');

    return `${url.origin}${path}`;
  } catch {
    return null;
  }
};

export { xtreamServerOf };
