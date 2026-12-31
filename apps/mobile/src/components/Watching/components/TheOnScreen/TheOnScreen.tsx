import { useState } from "react";
import { ListPlus, User } from "@keyline-icons/react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { onScreenAt } from "@ValenceClient/playback/onScreenAt";
import { useMyPlaylists } from "@ValenceClient/music/useMyPlaylists";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { APlayerAction } from "@ValenceMobile/components/Watching/components/APlayerAction/APlayerAction";
import { APlayerPanel } from "@ValenceMobile/components/Watching/components/APlayerPanel/APlayerPanel";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import { askWhichPlaylist } from "@ValenceMobile/music/askWhichPlaylist";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { FONTS } from "@ValenceNative/theme/FONTS";
import type { TheOnScreenProps } from "@ValenceMobile/components/Watching/components/TheOnScreen/TheOnScreen.types";
import { t } from "@ValenceI18n/t";

const PORTRAIT_WIDE = 92;

const COVER = 48;

const styles = StyleSheet.create({
  card: { gap: 6, width: PORTRAIT_WIDE },
  cover: { borderRadius: 6, height: COVER, width: COVER },
  name: { color: PLAYER_LOOK.colours.text, fontFamily: FONTS.sans.bold, fontSize: 14 },
  photo: { height: "100%", width: "100%" },
  portrait: {
    alignItems: "center",
    aspectRatio: 2 / 3,
    backgroundColor: PLAYER_LOOK.colours.chip,
    borderRadius: 8,
    justifyContent: "center",
    overflow: "hidden",
  },
  row: { gap: 14, paddingRight: 24 },
  song: { alignItems: "center", flexDirection: "row", gap: 12 },
  songLine: { alignItems: "center", flexDirection: "row", gap: 16 },
  songSaid: { flexShrink: 1, gap: 2 },
  whole: { gap: 16 },
});

/**
 * Who was in the scene and which song was playing as it opened, along the foot of the picture and
 * left as it was while the film plays on: each person's photo, name and part, opening their page, and the song, which opens its album
 * and can be put in a playlist where the music library has it.
 *
 * @param onScreen - Who appears in the film and what plays in it, and when.
 * @param player - What is playing, for where it has got to.
 * @param castAt - How far in a Chromecast has got, while it is cast.
 * @param onLookAtPerson - Told whose page to open.
 * @param onAlbum - Told which album to open.
 * @param onClose - Told they are done.
 */
const TheOnScreen = ({
  onScreen,
  player,
  castAt,
  onLookAtPerson,
  onAlbum,
  onClose,
}: TheOnScreenProps) => {
  const playlists = useMyPlaylists();
  const [{ people, song }] = useState(() => onScreenAt(onScreen, castAt ?? player.currentTime));
  const track = song?.track ?? null;
  const theSong =
    song === null ? null : (
      <View style={styles.song}>
        {song.coverUrl === null ? null : (
          <ARemotePicture style={styles.cover} uri={onThisServer(song.coverUrl)} />
        )}
        <View style={styles.songSaid}>
          <Text style={styles.name} numberOfLines={1}>
            {song.title}
          </Text>
          <Text style={PLAYER_LOOK.styles.small} numberOfLines={1}>
            {song.artist}
          </Text>
        </View>
      </View>
    );

  return (
    <APlayerPanel label={t("common.close")} onClose={onClose} isAlongTheFoot>
      <View style={styles.whole}>
        <Text style={PLAYER_LOOK.styles.heading}>{t("common.whosOnScreen")}</Text>

        {people.length === 0 && song === null ? (
          <Text style={PLAYER_LOOK.styles.label}>{t("common.whosOnScreen.nobodyInThisScene")}</Text>
        ) : null}

        {song === null ? null : track === null ? (
          theSong
        ) : (
          <View style={styles.songLine}>
            <Button
              tone="bare"
              label={`${song.title}, ${song.artist}`}
              onPress={() => {
                onAlbum(track.album.id);
              }}
            >
              {theSong}
            </Button>
            <APlayerAction
              icon={ListPlus}
              label={t("common.addToPlaylist")}
              onPress={() => {
                askWhichPlaylist(
                  track.title,
                  () => Promise.resolve([track.id]),
                  playlists.mine,
                  playlists.changed,
                  undefined,
                );
              }}
            />
          </View>
        )}

        {people.length === 0 ? null : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.row}
          >
            {people.map((person) => (
              <Button
                key={person.personId}
                tone="bare"
                label={person.role === "" ? person.name : `${person.name}, ${person.role}`}
                onPress={() => {
                  onLookAtPerson(person.personId);
                }}
              >
                <View style={styles.card}>
                  <View style={styles.portrait}>
                    {person.imageUrl === null ? (
                      <Icon of={User} size={32} colour={PLAYER_LOOK.colours.quiet} />
                    ) : (
                      <ARemotePicture style={styles.photo} uri={person.imageUrl} />
                    )}
                  </View>
                  <Text style={styles.name} numberOfLines={1}>
                    {person.name}
                  </Text>
                  <Text style={PLAYER_LOOK.styles.small} numberOfLines={1}>
                    {person.role}
                  </Text>
                </View>
              </Button>
            ))}
          </ScrollView>
        )}
      </View>
    </APlayerPanel>
  );
};

TheOnScreen.displayName = "TheOnScreen";

export { TheOnScreen };
