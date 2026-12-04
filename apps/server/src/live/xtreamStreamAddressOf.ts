import type { XtreamLogin } from '@ValenceContracts/schemas/LiveTv';

/**
 * Where an Xtream provider sends one live channel, as MPEG-TS, which the media service copies and
 * shares between everybody watching it.
 *
 * @param login - The server and the account.
 * @param streamId - The channel's id at the provider.
 * @returns The address.
 */
const xtreamStreamAddressOf = (login: XtreamLogin, streamId: string): string =>
  `${login.address}/live/${encodeURIComponent(login.username)}/${encodeURIComponent(login.password)}/${encodeURIComponent(streamId)}.ts`;

export { xtreamStreamAddressOf };
