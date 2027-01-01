import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { Download, Play, Shuffle } from "@keyline-icons/react-native";
import { useMayRequestMusic } from "@ValenceClient/requests/useMayRequestMusic";
import { useMayRequestSongs } from "@ValenceClient/requests/useMayRequestSongs";
import { useRereadAfterSongRequest } from "@ValenceClient/requests/useRereadAfterSongRequest";
import { requestTheSongOf } from "@ValenceNative/requests/requestTheSongOf";
import { chooseOnScreen } from "@ValenceTv/requests/chooseOnScreen";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { useMusicPlayer } from "@ValenceClient/music/useMusicPlayer";
import { Button } from "@ValenceTv/components/Button/Button";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { MusicCover } from "@ValenceTv/components/MusicCover/MusicCover";
import { MusicShelf } from "@ValenceTv/components/MusicShelf/MusicShelf";
import { TrackRow } from "@ValenceTv/components/TrackRow/TrackRow";
import { PreviewRow } from "@ValenceTv/components/PreviewRow/PreviewRow";
import { rowsOf } from "@ValenceTv/screens/MusicCollection/rowsOf";
import { firstOfTheMix } from "@ValenceClient/music/firstOfTheMix";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import { useCollection } from "@ValenceTv/screens/MusicCollection/useCollection";
import { useStopsPreviewsOnLeaving } from "@ValenceClient/music/useStopsPreviewsOnLeaving";
import type { MusicCollectionProps } from "@ValenceTv/screens/MusicCollection/MusicCollection.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const COVER = 360;

const KINDS = {
  album: t("common.album"),
  artist: t("common.artist"),
  playlist: t("common.playlist"),
  liked: t("common.playlist"),
  mix: t("common.mixByValence"),
} as const;

/**
 * An album, an artist, a playlist, a mix Valence made or somebody's liked songs, as the
 * television's music apps show one: its picture beside its name, what it is and how long it lasts,
 * Play and Shuffle beneath, and then every song on it. An artist's page lists their most played
 * songs, ten until Show all is chosen, and ends with their albums.
 *
 * Choosing a song plays the list from there and opens what is playing; the page is lit by its own
 * picture. A song the library does not have has a Request button beside it, where somebody may ask
 * for music: it asks for the song on its own or its whole album, or only the album where the server
 * cannot fetch a song by itself. A playlist's song somebody already asked for says so instead.
 *
 * @param view - Which page it is.
 * @param onPlayed - Told once something has started playing, to show it.
 * @param onOpen - Told which of an artist's albums was chosen.
 * @param onLight - Told which picture lights the page.
 */
const MusicCollection = ({ view, onPlayed, onOpen, onLight }: MusicCollectionProps) => {
  const collection = useCollection(view);
  const reread = useRereadAfterSongRequest();
  const mayRequestMusic = useMayRequestMusic();
  const maySongs = useMayRequestSongs();
  const [isAllOfIt, setIsAllOfIt] = useState(false);

  useStopsPreviewsOnLeaving();
  const { state, player } = useMusicPlayer(theMusicPlayer());
  const room = useRoomToFill();
  const art = collection?.item.art ?? null;

  useEffect(() => {
    onLight(art);
  }, [art, onLight]);

  const playFrom = useCallback(
    (at: number, isShuffled = false) => {
      if (collection === null || collection.tracks.length === 0) {
        return;
      }

      player.play(collection.tracks, at, {
        source: collection.source,
        isOrdered: collection.isOrdered,
        isShuffled,
      });
      onPlayed();
    },
    [collection, player, onPlayed],
  );

  if (collection === null) {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
      </View>
    );
  }

  const header = (
    <View style={styles.header}>
      <MusicCover kind={collection.item.kind} art={collection.item.art} size={COVER} isUrgent />

      <View style={styles.about}>
        <Text style={styles.kind}>{KINDS[view.kind]}</Text>
        <Text numberOfLines={2} style={styles.title}>
          {collection.item.title}
        </Text>
        {collection.by === null ? null : (
          <Text numberOfLines={1} style={styles.by}>
            {collection.by}
          </Text>
        )}
        <Text style={styles.facts}>{collection.facts}</Text>

        <View style={styles.actions}>
          <Button
            label={t("common.play")}
            icon={Play}
            variant="primary"
            hasPreferredFocus
            isDisabled={collection.tracks.length === 0}
            onPress={() => {
              playFrom(0);
            }}
          />
          <Button
            label={t("common.shuffle")}
            icon={Shuffle}
            variant="secondary"
            isDisabled={collection.tracks.length === 0 || collection.isOrdered}
            onPress={() => {
              playFrom(Math.floor(Math.random() * collection.tracks.length), true);
            }}
          />
        </View>
      </View>
    </View>
  );

  return (
    <FadeIn>
      <View style={styles.page} onLayout={room.onLayout}>
        {room.height === null ? null : (
          <FlatList
            {...roomAtTheEdge("down")}
            testID="collection-rows"
            style={{ height: room.height }}
            data={rowsOf(
              isAllOfIt || collection.rowsAtFirst === null
                ? collection
                : firstOfTheMix(collection, collection.rowsAtFirst),
            )}
            keyExtractor={(row) => row.key}
            contentContainerStyle={styles.inside}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={header}
            ListFooterComponent={
              <>
                {collection.rowsAtFirst !== null &&
                collection.tracks.length + collection.missing.length > collection.rowsAtFirst ? (
                  <View style={styles.more}>
                    <Button
                      label={isAllOfIt ? t("common.showFewer") : t("common.showAll")}
                      variant="soft"
                      isPill
                      onPress={() => {
                        setIsAllOfIt((was) => !was);
                      }}
                    />
                  </View>
                ) : null}
                {collection.albums.length === 0 ? null : (
                  <View style={styles.footer}>
                    <MusicShelf
                      title={t("common.albums")}
                      items={collection.albums}
                      onOpen={onOpen}
                    />
                  </View>
                )}
              </>
            }
            renderItem={({ item }) => (
              <View style={styles.track}>
                {item.kind === "missing" ? (
                  <View style={styles.missing}>
                    <View style={styles.preview}>
                      <PreviewRow
                        title={item.song.title}
                        artist={item.song.artist}
                        seconds={item.song.seconds}
                        previewUrl={item.song.previewUrl}
                      />
                    </View>
                    {item.song.isRequested ? (
                      <Text style={styles.requested}>{t("common.requested")}</Text>
                    ) : mayRequestMusic ? (
                      <Button
                        label={t("common.request")}
                        spokenLabel={t("common.requestTitle", { title: item.song.title })}
                        icon={Download}
                        variant="soft"
                        isPill
                        onPress={() => {
                          requestTheSongOf(
                            {
                              title: item.song.title,
                              artist: item.song.artist,
                              album: item.song.album,
                              releaseId: item.song.releaseId,
                            },
                            maySongs,
                            chooseOnScreen,
                            reread,
                          );
                        }}
                      />
                    ) : null}
                  </View>
                ) : (
                  <TrackRow
                    track={item.track}
                    place={item.at}
                    isCurrent={state.current?.id === item.track.id}
                    isPlaying={state.isPlaying}
                    showsAlbum={collection.showsAlbum}
                    onPress={playFrom}
                  />
                )}
              </View>
            )}
          />
        )}
      </View>
    </FadeIn>
  );
};

MusicCollection.displayName = "MusicCollection";

const styles = StyleSheet.create({
  page: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  inside: { paddingTop: tokens.space.xl, paddingBottom: tokens.space.xl },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: tokens.space.xl,
    paddingHorizontal: tokens.space.edge,
    paddingBottom: tokens.space.lg,
  },
  about: { flex: 1, gap: tokens.space.xs },
  kind: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 2,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    ...lineOnAndroid(tokens.type.hero),
    fontWeight: "800",
  },
  by: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
  facts: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  actions: { flexDirection: "row", gap: tokens.space.md, marginTop: tokens.space.md },
  track: { paddingHorizontal: tokens.space.edge - tokens.space.md },
  missing: { flexDirection: "row", alignItems: "center", gap: tokens.space.md },
  preview: { flex: 1 },
  requested: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    paddingHorizontal: tokens.space.md,
  },
  footer: { marginTop: tokens.space.lg },
  more: {
    flexDirection: "row",
    paddingHorizontal: tokens.space.edge,
    paddingTop: tokens.space.md,
  },
});

export { MusicCollection };
