import type { XtreamLogin } from '@ValenceContracts/schemas/LiveTv';

/**
 * The address of one of an Xtream provider's pages, asked with the account and anything else the
 * page takes.
 *
 * @param login - The server and the account.
 * @param page - Which page: the API or the guide.
 * @param asking - What else to ask, such as the API's action.
 * @returns The address.
 */
const xtreamApiAddressOf = (
  login: XtreamLogin,
  page: 'player_api.php' | 'xmltv.php',
  asking: Readonly<Record<string, string>> = {},
): string => {
  const query = new URLSearchParams({
    username: login.username,
    password: login.password,
    ...asking,
  });

  return `${login.address}/${page}?${query.toString()}`;
};

export { xtreamApiAddressOf };
