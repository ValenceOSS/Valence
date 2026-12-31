import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { ImportedList, ImportedSong } from "@ValenceServer/playlists/import/ImportedSong";

const PAGES_READ = 40;

const ItemsSchema = z.object({
  nextPageToken: z.string().optional(),
  items: z
    .array(
      z
        .object({
          snippet: z.object({
            title: z.string(),
            videoOwnerChannelTitle: z.string().optional(),
          }),
        })
        .nullable()
        .catch(null),
    )
    .catch([]),
});

const PlaylistSchema = z.object({
  items: z.array(z.object({ snippet: z.object({ title: z.string() }) })).catch([]),
});

/**
 * A song from a YouTube video: by "Artist - Title" where its title says so, or by its title and the
 * channel it is on otherwise, which for YouTube Music's own uploads is the artist's "Topic" channel.
 *
 * @param title - The video's title.
 * @param channel - Its channel.
 * @returns The song, or null where the video is gone, which leaves it on no channel.
 */
const songOf = (title: string, channel: string | undefined): ImportedSong | null => {
  if (channel === undefined) {
    return null;
  }

  const clean = title
    .replace(/\s*[([](?:official|lyric|audio|video|visuali[sz]er|hd|4k)[^)\]]*[)\]]/giu, "")
    .trim();
  const split = /\s+[-–—]\s+/u.exec(clean);

  if (split !== null && !channel.endsWith(" - Topic")) {
    return {
      artist: clean.slice(0, split.index).trim(),
      title: clean.slice(split.index + split[0].length).trim(),
      album: null,
    };
  }

  const artist = channel
    .replace(/\s+-\s+Topic$/u, "")
    .replace(/VEVO$/u, "")
    .trim();

  return artist === "" ? null : { artist, title: clean, album: null };
};

/**
 * Reads the songs of a public YouTube or YouTube Music playlist from its link, through the YouTube
 * Data API.
 *
 * @param web - The way out to the web.
 * @param key - The YouTube Data API key.
 * @param link - The playlist's link, or its id.
 * @returns The list, or null where it is not a playlist's link or could not be read.
 */
const readYouTubePlaylist = async (
  web: MusicWeb,
  key: string,
  link: string,
): Promise<ImportedList | null> => {
  const id =
    /[?&]list=([\w-]+)/u.exec(link)?.[1] ?? /^(?:PL|OL|RD|UU|FL|LL)[\w-]+$/u.exec(link)?.[0];

  if (id === undefined) {
    return null;
  }

  const songs: (ImportedSong | null)[] = [];
  let token: string | undefined;

  for (let page = 0; page < PAGES_READ; page += 1) {
    const read = ItemsSchema.safeParse(
      await web.json(
        `https://www.googleapis.com/youtube/v3/playlistItems?${new URLSearchParams({
          part: "snippet",
          maxResults: "50",
          playlistId: id,
          key,
          ...(token === undefined ? {} : { pageToken: token }),
        }).toString()}`,
      ),
    );

    if (!read.success) {
      return page === 0
        ? null
        : {
            name: null,
            songs: songs.flatMap((one) => (one === null ? [] : [one])),
            skipped: songs.filter((one) => one === null).length,
          };
    }

    songs.push(
      ...read.data.items.map((item) =>
        item === null ? null : songOf(item.snippet.title, item.snippet.videoOwnerChannelTitle),
      ),
    );
    token = read.data.nextPageToken;

    if (token === undefined) {
      break;
    }
  }

  const about = PlaylistSchema.safeParse(
    await web.json(
      `https://www.googleapis.com/youtube/v3/playlists?${new URLSearchParams({ part: "snippet", id, key }).toString()}`,
    ),
  );

  return {
    name: about.success ? (about.data.items[0]?.snippet.title ?? null) : null,
    songs: songs.flatMap((one) => (one === null ? [] : [one])),
    skipped: songs.filter((one) => one === null).length,
  };
};

export { readYouTubePlaylist };
