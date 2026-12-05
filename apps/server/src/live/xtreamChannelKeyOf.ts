/**
 * What an Xtream channel is known by from one reading to the next: its id at the provider, read from
 * the end of its stream's address, rather than the whole address, which carries the account's
 * password. A changed password or a provider's new domain keeps every channel, and each profile's
 * favourites with it.
 *
 * @param streamUrl - The channel's stream address.
 * @returns The key.
 */
const xtreamChannelKeyOf = (streamUrl: string): string =>
  `xtream:${streamUrl.slice(streamUrl.lastIndexOf('/') + 1).replace(/\.[a-z0-9]+$/iu, '')}`;

export { xtreamChannelKeyOf };
