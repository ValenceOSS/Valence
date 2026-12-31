import { LEVELLINGS } from "@ValenceClient/music/musicPreferences";
import type { MusicLevelling } from "@ValenceClient/music/musicPreferences";
import { t } from "@ValenceI18n/t";

const WORDS: Readonly<Record<MusicLevelling, { label: string; detail: string }>> = {
  off: {
    label: t("common.off"),
    detail: t("client.music.levellingChoices.songsPlayAsTheyWereMastered"),
  },
  track: {
    label: t("client.music.levellingChoices.eachSong"),
    detail: t("client.music.levellingChoices.everySongPlaysAtOneLoudness"),
  },
  album: {
    label: t("client.music.levellingChoices.wholeAlbums"),
    detail: t("client.music.levellingChoices.albumsKeepTheirQuietAndLoud"),
  },
};

/**
 * The ways music can be evened out to one loudness, named for a menu as every client offers them.
 *
 * @returns Each choice, its name and what it does.
 */
const levellingChoices = (): { id: MusicLevelling; label: string; detail: string }[] =>
  LEVELLINGS.map((id) => ({ id, ...WORDS[id] }));

export { levellingChoices };
