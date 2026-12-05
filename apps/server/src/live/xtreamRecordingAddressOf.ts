import type { XtreamLogin } from '@ValenceContracts/schemas/LiveTv';

/**
 * Where an Xtream provider sends a recording of one channel to catch up on, as MPEG-TS: so many
 * minutes from a start written by the provider's own clock.
 *
 * @param login - The server and the account.
 * @param streamId - The channel's id at the provider.
 * @param minutes - How long the recording runs.
 * @param from - Where it starts, as the provider writes it, `YYYY-MM-DD:HH-MM`.
 * @returns The address.
 */
const xtreamRecordingAddressOf = (
  login: XtreamLogin,
  streamId: string,
  minutes: number,
  from: string,
): string =>
  `${login.address}/timeshift/${encodeURIComponent(login.username)}/${encodeURIComponent(login.password)}/${minutes.toString()}/${from}/${encodeURIComponent(streamId)}.ts`;

export { xtreamRecordingAddressOf };
