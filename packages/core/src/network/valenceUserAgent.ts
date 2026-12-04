/**
 * What Valence calls itself to the sites and providers it asks for anything: its name and version,
 * as a media player calls itself to an IPTV provider, or with where to read about it besides, as the
 * music databases it asks ask to be told.
 *
 * @param version - The server's version.
 * @param isContactable - Whether it says where to read about Valence, for a site that asks for that.
 * @returns The user agent.
 */
const valenceUserAgent = (version: string, isContactable = false): string =>
  isContactable
    ? // oxlint-disable-next-line valence/no-hard-coded-strings -- a user agent, read by sites rather than by people
      `Valence/${version} ( https://github.com/ValenceOSS/Valence )`
    : `Valence/${version}`;

export { valenceUserAgent };
