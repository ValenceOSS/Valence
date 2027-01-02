import { useStockedKinds } from "@ValenceClient/library/useStockedKinds";
import { User } from "@keyline-icons/react-native";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { albumArtworkUrl, artistImageUrl } from "@ValenceClient/music/fetchMusic";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { AFilterChips } from "@ValenceMobile/components/AFilterChips/AFilterChips";
import { AMusicTile } from "@ValenceMobile/components/AMusicTile/AMusicTile";
import { APlaylistDetails } from "@ValenceMobile/components/APlaylistDetails/APlaylistDetails";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { TheAudioHome } from "@ValenceMobile/components/TheLibrary/components/TheMusic/components/TheAudioHome/TheAudioHome";
import { TheSongs } from "@ValenceMobile/components/TheLibrary/components/TheMusic/components/TheSongs/TheSongs";
import { useAudiobooksPart } from "@ValenceMobile/components/TheLibrary/components/TheMusic/useAudiobooksPart";
import { usePodcastsPart } from "@ValenceMobile/components/TheLibrary/components/TheMusic/usePodcastsPart";
import { useRadioPart } from "@ValenceMobile/components/TheLibrary/components/TheMusic/useRadioPart";
import { usePlaylistsPart } from "@ValenceMobile/components/TheLibrary/components/TheMusic/usePlaylistsPart";
import { useAskAboutAnAlbum } from "@ValenceMobile/music/useAskAboutAnAlbum";
import { tileRowsOf } from "@ValenceMobile/music/tileRowsOf";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { PartOfAudio } from "@ValenceMobile/music/PartOfAudio";
import type { TheMusicProps } from "@ValenceMobile/components/TheLibrary/components/TheMusic/TheMusic.types";
import { t } from "@ValenceI18n/t";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";

const SECTIONS = [
  "home",
  "songs",
  "albums",
  "artists",
  "playlists",
  "podcasts",
  "radio",
  "audiobooks",
] as const;

type Section = (typeof SECTIONS)[number];

const styles = StyleSheet.create({
  above: { gap: 24, paddingBottom: 16 },
  chips: { marginHorizontal: -SCREEN_EDGE },
});

/**
 * The audio tab, laid out as the web's audio section is: a row of chips along the top to move
 * between its parts — the front page of everything somebody listens to, every song, every album,
 * every artist, the playlists, podcasts, radio and audiobooks — each drawn beneath the chips in
 * place. A part's long grid of albums, artists, shows, stations or books is laid out two to a row
 * and drawn only as it comes near the screen, as every song is, so the tab stays quick however much
 * is in the library; and a part reads nothing until it is chosen. A kids’ profile has no podcasts
 * or radio; radio is there only for a profile that may hear music, and audiobooks only for one with
 * any to hear.
 *
 * @param header - What sits above it, which the library draws.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onPlaylist - Told to open a playlist.
 * @param onLiked - Told to open the songs this profile has liked.
 * @param onMix - Told to open a mix Valence made.
 * @param onBook - Told to open an audiobook.
 * @param onPodcast - Told to open a podcast.
 * @param onAsk - Told to ask for an album or a book the library does not have.
 * @param onAllAlbums - Told somebody wants every album, not only the latest.
 * @param onAllCompilations - Told somebody wants every compilation, not only the latest.
 * @param onScrolled - Told whether it has been scrolled from its top.
 */
const TheMusic = ({
  header,
  onAlbum,
  onArtist,
  onPlaylist,
  onLiked,
  onMix,
  onBook,
  onPodcast,
  onAsk,
  onAllAlbums,
  onAllCompilations,
  onScrolled,
}: TheMusicProps) => {
  const askAboutAnAlbum = useAskAboutAnAlbum(onPlaylist);
  const colours = useTheColours();
  const cache = useQueryClient();
  const { width } = useWindowDimensions();
  const [isMaking, setIsMaking] = useState(false);
  const isKids = useIsWatchingKids();
  const stock = useStockedKinds();
  const sections: readonly Section[] = SECTIONS.filter(
    (one) =>
      (one !== "podcasts" || !isKids) &&
      (one !== "radio" || (!isKids && (stock === null || stock.music))) &&
      (one !== "audiobooks" || stock?.audiobooks === true),
  );
  const [chosenSection, setSection] = useState<Section | null>(null);
  const defaultSection: Section =
    stock !== null && !stock.music && stock.audiobooks ? "audiobooks" : "home";
  const section =
    chosenSection !== null && sections.includes(chosenSection) ? chosenSection : defaultSection;
  const albums = useQuery({ ...musicQueries.albums("title"), enabled: section === "albums" });
  const artists = useQuery({ ...musicQueries.artists(), enabled: section === "artists" });
  const podcasts = usePodcastsPart(onPodcast, section === "podcasts");
  const radio = useRadioPart(section === "radio");
  const audiobooks = useAudiobooksPart(onBook, onAsk, section === "audiobooks");
  const names: Record<Section, string> = {
    home: t("common.home"),
    songs: t("common.songs2"),
    albums: t("common.albums"),
    artists: t("common.artists"),
    playlists: t("common.playlists"),
    podcasts: t("common.podcasts"),
    radio: t("screens.mixArtwork.station"),
    audiobooks: t("screens.adminArea.cataloguePanel.audiobooks"),
  };
  const makePlaylist = () => {
    setIsMaking(true);
  };
  const playlistsPart = usePlaylistsPart({
    onPlaylist,
    onLiked,
    onNew: makePlaylist,
    isWanted: section === "playlists",
  });

  const top = (
    <>
      {header}
      <View style={styles.chips}>
        <AFilterChips
          label={t("phone.audio.partsOfTheAudioTab")}
          chips={sections.map((one) => ({ id: one, label: names[one] }))}
          value={section}
          onSelect={(chosen) => {
            setSection(sections.find((one) => one === chosen) ?? "home");
          }}
        />
      </View>
    </>
  );

  if (section === "songs") {
    return (
      <TheSongs
        header={top}
        onAlbum={onAlbum}
        onArtist={onArtist}
        onPlaylist={onPlaylist}
        {...(onScrolled === undefined ? {} : { onScrolled })}
      />
    );
  }

  const waiting = (isPending: boolean) =>
    isPending ? <ASpinner colour={colours.textMuted} /> : null;

  const part: PartOfAudio =
    section === "podcasts"
      ? podcasts
      : section === "radio"
        ? radio
        : section === "audiobooks"
          ? audiobooks
          : section === "albums"
            ? {
                above: waiting(albums.isPending),
                tiles: (albums.data ?? []).map((album) => ({
                  key: album.id,
                  draw: (side) => (
                    <AMusicTile
                      side={side}
                      title={album.title}
                      detail={album.artist.name}
                      artwork={album.hasArtwork ? onThisServer(albumArtworkUrl(album.id)) : null}
                      onPress={() => {
                        onAlbum(album.id);
                      }}
                      onLongPress={() => {
                        askAboutAnAlbum(album);
                      }}
                    />
                  ),
                })),
              }
            : section === "artists"
              ? {
                  above: waiting(artists.isPending),
                  tiles: (artists.data ?? []).map((artist) => ({
                    key: artist.id,
                    draw: (side) => (
                      <AMusicTile
                        side={side}
                        title={artist.name}
                        artwork={artist.hasImage ? onThisServer(artistImageUrl(artist.id)) : null}
                        isRound
                        standIn={User}
                        onPress={() => {
                          onArtist(artist.id);
                        }}
                      />
                    ),
                  })),
                }
              : section === "playlists"
                ? playlistsPart
                : {
                    above: (
                      <TheAudioHome
                        onAlbum={onAlbum}
                        onArtist={onArtist}
                        onPlaylist={onPlaylist}
                        onLiked={onLiked}
                        onMix={onMix}
                        onBook={onBook}
                        onPodcast={onPodcast}
                        onAsk={onAsk}
                        onAllAlbums={onAllAlbums}
                        {...(onAllCompilations === undefined ? {} : { onAllCompilations })}
                        onMakePlaylist={makePlaylist}
                      />
                    ),
                    tiles: [],
                  };

  return (
    <Screen
      scrolls
      isSeeThrough
      {...(onScrolled === undefined ? {} : { onScrolled })}
      rows={tileRowsOf(part.tiles, width - SCREEN_EDGE_DRAWN * 2)}
      afterRows={
        <>
          {part.below}
          <APlaylistDetails
            isOpen={isMaking}
            editing={null}
            onClose={() => {
              setIsMaking(false);
            }}
            onDone={(playlistId) => {
              setIsMaking(false);
              void cache.invalidateQueries({ queryKey: musicQueries.key });
              onPlaylist(playlistId);
            }}
          />
        </>
      }
    >
      {top}
      <View key={section} style={styles.above}>
        {part.above}
      </View>
    </Screen>
  );
};

TheMusic.displayName = "TheMusic";

export { TheMusic };
