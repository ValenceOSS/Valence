import type { FakeXtreamLineup } from "@ValenceTranscoder/xtream/fakeXtreamLineup";

/**
 * Writes text for inside a quoted M3U attribute.
 *
 * @param text - The text.
 * @returns It, with nothing that would end the attribute.
 */
const attributeOf = (text: string): string => text.replaceAll('"', "'");

/**
 * The playlist a stand-in Xtream provider exports from get.php, as `m3u_plus`: every live channel
 * with its guide id, name, logo and category, its stream address under the account, and the
 * provider's guide named in the header.
 *
 * @param lineup - The categories and channels.
 * @param origin - Where the provider is.
 * @param username - The account's name.
 * @param password - The account's password.
 * @returns The playlist.
 */
const fakeXtreamPlaylist = (
  lineup: FakeXtreamLineup,
  origin: string,
  username: string,
  password: string,
): string => {
  const account = `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
  const categories = new Map(
    lineup.categories.map((category) => [category.category_id, category.category_name]),
  );

  return [
    `#EXTM3U url-tvg="${origin}/xmltv.php?${account}"`,
    ...lineup.streams.flatMap((stream) => [
      `#EXTINF:-1 tvg-id="${attributeOf(stream.epg_channel_id)}" tvg-name="${attributeOf(stream.name)}" tvg-logo="${attributeOf(stream.stream_icon)}" group-title="${attributeOf(categories.get(stream.category_id) ?? "")}",${stream.name}`,
      `${origin}/live/${encodeURIComponent(username)}/${encodeURIComponent(password)}/${stream.stream_id.toString()}.ts`,
    ]),
    "",
  ].join("\n");
};

export { fakeXtreamPlaylist };
