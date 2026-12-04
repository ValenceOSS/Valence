import type { XtreamLogin, XtreamStreamFormat } from '@ValenceContracts/schemas/LiveTv';

/**
 * Where an Xtream provider sends one live channel, as MPEG-TS or as HLS, which the media service
 * copies and shares between everybody watching it.
 *
 * @param login - The server and the account.
 * @param streamId - The channel's id at the provider.
 * @param format - Which the provider is asked for, MPEG-TS unless the source says HLS.
 * @returns The address.
 */
const xtreamStreamAddressOf = (
  login: XtreamLogin,
  streamId: string,
  format: XtreamStreamFormat = 'ts',
): string =>
  `${login.address}/live/${encodeURIComponent(login.username)}/${encodeURIComponent(login.password)}/${encodeURIComponent(streamId)}.${format === 'hls' ? 'm3u8' : 'ts'}`;

export { xtreamStreamAddressOf };
