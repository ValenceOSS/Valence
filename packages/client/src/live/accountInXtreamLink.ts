/**
 * The account in a link an Xtream provider gave, such as a `get.php` playlist link, which carries the
 * username and password in its address, so an admin who pastes one needn't type them again.
 *
 * @param link - The link as pasted.
 * @returns The username and password, or nothing where the link carries no account.
 */
const accountInXtreamLink = (link: string): { username: string; password: string } | null => {
  try {
    const query = new URL(link.trim()).searchParams;
    const username = query.get('username') ?? '';
    const password = query.get('password') ?? '';

    return username === '' || password === '' ? null : { username, password };
  } catch {
    return null;
  }
};

export { accountInXtreamLink };
