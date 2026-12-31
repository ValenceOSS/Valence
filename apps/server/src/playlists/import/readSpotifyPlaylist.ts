import { z } from "zod";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import type { ImportedList } from "@ValenceServer/playlists/import/ImportedSong";

const PageSchema = z.object({
  props: z.object({
    pageProps: z.object({
      state: z.object({
        data: z.object({
          entity: z.object({
            name: z.string().catch(""),
            trackList: z
              .array(z.object({ title: z.string(), subtitle: z.string() }).nullable().catch(null))
              .catch([]),
          }),
        }),
      }),
    }),
  }),
});

/**
 * Reads the songs of a public Spotify playlist from its link, through the page Spotify serves for
 * embedding it elsewhere, which needs no developer account.
 *
 * @param web - The way out to the web.
 * @param link - The playlist's link, or its id.
 * @returns The list, or null where it is not a playlist's link or could not be read.
 */
const readSpotifyPlaylist = async (web: MusicWeb, link: string): Promise<ImportedList | null> => {
  const id =
    /playlist[/:]([A-Za-z0-9]{22})/u.exec(link)?.[1] ?? /^[A-Za-z0-9]{22}$/u.exec(link)?.[0];

  if (id === undefined) {
    return null;
  }

  const page = await web.text(`https://open.spotify.com/embed/playlist/${id}`);
  const data =
    page === null
      ? undefined
      : /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/u.exec(page)?.[1];

  if (data === undefined) {
    return null;
  }

  const read = PageSchema.safeParse(JSON.parse(data));

  if (!read.success) {
    return null;
  }

  const { name, trackList } = read.data.props.pageProps.state.data.entity;

  return {
    name: name === "" ? null : name,
    songs: trackList.flatMap((one) =>
      one === null ? [] : [{ title: one.title, artist: one.subtitle, album: null }],
    ),
    skipped: trackList.filter((one) => one === null).length,
  };
};

export { readSpotifyPlaylist };
