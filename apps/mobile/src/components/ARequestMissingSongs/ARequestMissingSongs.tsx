import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Alert, StyleSheet, View } from "react-native";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { albumKeysOf } from "@ValenceClient/requests/albumKeysOf";
import { askForEveryAlbum } from "@ValenceClient/requests/askForEveryAlbum";
import { askForEverySong } from "@ValenceClient/requests/askForEverySong";
import { toggledIn } from "@ValenceClient/requests/toggledIn";
import { describeStanding } from "@ValenceClient/requests/describeStanding";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { ASheet } from "@ValenceMobile/components/ASheet/ASheet";
import { Button } from "@ValenceMobile/components/Button/Button";
import { SegmentedRow } from "@ValenceMobile/components/SegmentedRow/SegmentedRow";
import { Toggle } from "@ValenceMobile/components/Toggle/Toggle";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ARequestMissingSongsProps } from "@ValenceMobile/components/ARequestMissingSongs/ARequestMissingSongs.types";
import { t } from "@ValenceI18n/t";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";

const COVER = 44;

const styles = StyleSheet.create({
  cover: { borderRadius: 6, height: COVER, overflow: "hidden", width: COVER },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 6 },
  said: { flex: 1, gap: 2 },
});

/**
 * Requests the albums a playlist's missing songs are on, all at once, in the phone's own sheet, as
 * the web's dialog for it does: each album once, found by the server as the sheet opens and switched
 * on where it can be asked for, beside what stands in the way of any that cannot. The server goes on
 * looking if the sheet is put away, and nothing can be requested until every album has been looked
 * for. Every album switched on is asked for at the server's quality for music. Where the server can
 * fetch a song on its own, the songs themselves are offered first, each asked for by itself; what
 * was asked for, refused and not found on its own is said, and the albums are offered instead of any
 * not found, switched on only where one of those songs is on it. Nothing can be switched while
 * anything is being asked for, and putting the sheet away puts every choice back as it was.
 *
 * @param playlistId - The playlist.
 * @param songs - Its missing songs.
 * @param maySongs - Whether the server can fetch a song on its own.
 * @param isOpen - Whether the sheet is up.
 * @param onClose - Told the sheet was put away, or the albums requested.
 * @param onRequested - Told once albums were requested, so what shows requests can be read again.
 */
const ARequestMissingSongs = ({
  playlistId,
  songs = [],
  maySongs = false,
  isOpen,
  onClose,
  onRequested,
}: ARequestMissingSongsProps) => {
  const colours = useTheColours();
  const matching = useQuery(requestsQueries.missingAlbums(playlistId, isOpen));
  const albums = matching.data?.albums ?? [];
  const isMatching = matching.data?.isMatching !== false;
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const [wanted, setWanted] = useState<ReadonlySet<string> | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [choice, setChoice] = useState<"songs" | "albums">("songs");
  const [songsLeftOut, setSongsLeftOut] = useState<ReadonlySet<string>>(new Set());
  const [notAlone, setNotAlone] = useState(0);
  const opening = useRef(0);
  const offersSongs = maySongs && songs.length > 0;
  const isSongs = offersSongs && choice === "songs";
  const songsTicked = songs.filter((one) => !songsLeftOut.has(one.key));
  const isTicked = (key: string) => (wanted === null || wanted.has(key)) !== flipped.has(key);
  const ticked = [
    ...new Set(
      albums.flatMap((album) =>
        album.found !== null && album.found.standing.status === "askable" && isTicked(album.key)
          ? [album.found.id]
          : [],
      ),
    ),
  ];
  const looking = albums.filter((album) => !album.isMatched).length;

  const close = () => {
    opening.current += 1;
    setChoice("songs");
    setFlipped(new Set());
    setWanted(null);
    setSongsLeftOut(new Set());
    setNotAlone(0);
    onClose();
  };

  const send = async () => {
    const asking = opening.current;

    setIsAsking(true);

    const { asked, refused } = await askForEveryAlbum(ticked, null);

    setIsAsking(false);
    onRequested();

    if (asking === opening.current) {
      close();
    }

    Alert.alert(
      t("common.count.albumsRequested", { count: asked }),
      refused === 0
        ? t("common.youCanFollowItUnderSearch")
        : t("common.count.albumsCouldNotBeRequested", { count: refused }),
    );
  };

  const sendSongs = async () => {
    const asking = opening.current;
    const sent = songsTicked;

    setIsAsking(true);

    const outcome = await askForEverySong(
      sent.map((one) => one.song),
      () => {},
    );
    const unsaid = [
      ...(outcome.refused === 0
        ? []
        : [t("common.count.songsCouldNotBeRequested", { count: outcome.refused })]),
      ...(outcome.notAlone.length === 0
        ? []
        : [t("common.count.songsNotFoundOnTheirOwn", { count: outcome.notAlone.length })]),
    ];

    setIsAsking(false);
    onRequested();

    if (asking === opening.current && outcome.notAlone.length > 0) {
      setNotAlone(outcome.notAlone.length);
      setWanted(albumKeysOf(sent, outcome.notAlone));
      setFlipped(new Set());
      setChoice("albums");
    } else if (asking === opening.current) {
      close();
    }

    Alert.alert(
      t("common.count.songsRequested", { count: outcome.asked }),
      unsaid.length === 0 ? t("common.youCanFollowItUnderSearch") : unsaid.join("\n\n"),
    );
  };

  return (
    <ASheet
      isOpen={isOpen}
      title={t("common.requestMissingSongs")}
      closeLabel={t("common.cancel")}
      onClose={close}
    >
      {offersSongs ? (
        <SegmentedRow
          label={t("common.songsOrWholeAlbums")}
          items={[
            { id: "songs", label: t("common.songs2") },
            { id: "albums", label: t("client.music.levellingChoices.wholeAlbums") },
          ]}
          value={choice}
          isDisabled={isAsking}
          onSelect={(id) => {
            setChoice(id === "albums" ? "albums" : "songs");
          }}
          fills
        />
      ) : null}

      <Words tone="muted">
        {isSongs
          ? t("common.requestsEachMissingSongOnItsOwn")
          : t("common.requestsTheAlbumsTheMissingSongsAreOn")}
      </Words>

      {!isSongs && notAlone > 0 ? (
        <Words tone="danger">
          {t("common.count.songsNotFoundOnTheirOwn", { count: notAlone })}
        </Words>
      ) : null}

      {isSongs ? (
        <View>
          {songs.map(({ key, song, coverUrl }) => (
            <View key={key} style={styles.row}>
              <View style={[styles.cover, { backgroundColor: colours.surfaceRaised }]}>
                {coverUrl === null ? null : (
                  <ARemotePicture style={styles.cover} uri={onThisServer(coverUrl)} />
                )}
              </View>

              <View style={styles.said}>
                <Words lines={1}>{song.title}</Words>
                <Words size="small" tone="muted" lines={1}>
                  {song.album === null ? song.artist : `${song.artist} · ${song.album}`}
                </Words>
              </View>

              <Toggle
                label={t("common.requestTitle", { title: song.title })}
                isOn={!songsLeftOut.has(key)}
                isDisabled={isAsking}
                onToggle={() => {
                  setSongsLeftOut((before) => toggledIn(before, key));
                }}
              />
            </View>
          ))}
        </View>
      ) : (
        <>
          {matching.isError ? (
            <Words tone="danger">{t("common.theMissingAlbumsCouldNotBeFound")}</Words>
          ) : null}

          {matching.data === undefined && !matching.isError ? (
            <ASpinner colour={colours.textMuted} />
          ) : null}

          <View>
            {albums.map((album) => {
              const { found } = album;
              const title = found?.title ?? album.title;
              const cover = album.coverUrl ?? found?.posterUrl ?? null;
              const standing = found === null ? null : describeStanding(found.standing);

              return (
                <View key={album.key} style={styles.row}>
                  <View style={[styles.cover, { backgroundColor: colours.surfaceRaised }]}>
                    {cover === null ? null : (
                      <ARemotePicture style={styles.cover} uri={onThisServer(cover)} />
                    )}
                  </View>

                  <View style={styles.said}>
                    <Words lines={1}>{title}</Words>
                    <Words size="small" tone="muted" lines={1}>
                      {[
                        found?.subtitle ?? album.artist,
                        t("common.count.songs", { count: album.songCount }),
                      ].join(" · ")}
                    </Words>
                  </View>

                  {!album.isMatched ? (
                    <ASpinner colour={colours.textMuted} />
                  ) : found === null ? (
                    <Words size="small" tone="muted">
                      {t("common.notFound")}
                    </Words>
                  ) : standing !== null ? (
                    <Words size="small" tone="muted">
                      {standing.label}
                    </Words>
                  ) : (
                    <Toggle
                      label={t("common.requestTitle", { title })}
                      isOn={isTicked(album.key)}
                      isDisabled={isAsking}
                      onToggle={() => {
                        setFlipped((before) => toggledIn(before, album.key));
                      }}
                    />
                  )}
                </View>
              );
            })}
          </View>

          {looking === 0 ? null : (
            <Words size="small" tone="muted">
              {t("common.count.stillLookingForAlbums", { count: looking })}
            </Words>
          )}
        </>
      )}

      {isSongs ? (
        <Button
          isBusy={isAsking}
          isDisabled={songsTicked.length === 0}
          onPress={() => {
            void sendSongs();
          }}
        >
          {t("common.count.requestSongs", { count: songsTicked.length })}
        </Button>
      ) : (
        <Button
          isBusy={isAsking}
          isDisabled={isMatching || ticked.length === 0}
          onPress={() => {
            void send();
          }}
        >
          {t("common.count.requestAlbums", { count: ticked.length })}
        </Button>
      )}
    </ASheet>
  );
};

ARequestMissingSongs.displayName = "ARequestMissingSongs";

export { ARequestMissingSongs };
