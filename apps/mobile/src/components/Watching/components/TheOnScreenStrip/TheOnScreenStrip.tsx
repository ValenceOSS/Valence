import { MusicNote, User } from "@keyline-icons/react-native";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { onScreenAt } from "@ValenceClient/playback/onScreenAt";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import { FONTS } from "@ValenceNative/theme/FONTS";
import type { TheOnScreenStripProps } from "@ValenceMobile/components/Watching/components/TheOnScreenStrip/TheOnScreenStrip.types";

const FACE = 36;

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    backgroundColor: PLAYER_LOOK.colours.chip,
    borderRadius: 999,
    flexDirection: "row",
    gap: 8,
    maxWidth: 220,
    padding: 4,
    paddingRight: 14,
  },
  face: {
    alignItems: "center",
    backgroundColor: PLAYER_LOOK.colours.chip,
    borderRadius: FACE / 2,
    height: FACE,
    justifyContent: "center",
    overflow: "hidden",
    width: FACE,
  },
  name: { color: PLAYER_LOOK.colours.text, fontFamily: FONTS.sans.bold, fontSize: 13 },
  photo: { height: "100%", width: "100%" },
  role: { color: PLAYER_LOOK.colours.quiet, fontFamily: FONTS.sans.semibold, fontSize: 11 },
  row: { gap: 8 },
  said: { flexShrink: 1 },
  whole: { flexGrow: 0, maxWidth: "100%" },
});

/**
 * Who is in the scene a film was paused on and which song was playing, as small pills under
 * the title, each opening its own page. Draws nothing where nobody is recognised.
 *
 * @param onScreen - Who appears in the film and what plays in it, and when.
 * @param at - Where it was paused.
 * @param onLookAtPerson - Told whose page to open.
 * @param onAlbum - Told which album to open, for a song in the music library.
 */
const TheOnScreenStrip = ({ onScreen, at, onLookAtPerson, onAlbum }: TheOnScreenStripProps) => {
  const { people, song } = onScreenAt(onScreen, at);

  if (people.length === 0 && song === null) {
    return null;
  }

  const track = song?.track ?? null;
  const theSong =
    song === null ? null : (
      <View style={styles.chip}>
        <View style={styles.face}>
          <Icon of={MusicNote} size={18} colour={PLAYER_LOOK.colours.text} />
        </View>
        <View style={styles.said}>
          <Text style={styles.name} numberOfLines={1}>
            {song.title}
          </Text>
          <Text style={styles.role} numberOfLines={1}>
            {song.artist}
          </Text>
        </View>
      </View>
    );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.whole}
      contentContainerStyle={styles.row}
    >
      {song === null || track === null ? (
        theSong
      ) : (
        <Button
          tone="bare"
          label={`${song.title}, ${song.artist}`}
          onPress={() => {
            onAlbum(track.album.id);
          }}
        >
          {theSong}
        </Button>
      )}

      {people.map((person) => (
        <Button
          key={person.personId}
          tone="bare"
          label={person.role === "" ? person.name : `${person.name}, ${person.role}`}
          onPress={() => {
            onLookAtPerson(person.personId);
          }}
        >
          <View style={styles.chip}>
            <View style={styles.face}>
              {person.imageUrl === null ? (
                <Icon of={User} size={18} colour={PLAYER_LOOK.colours.quiet} />
              ) : (
                <ARemotePicture style={styles.photo} uri={person.imageUrl} isTopKept />
              )}
            </View>
            <View style={styles.said}>
              <Text style={styles.name} numberOfLines={1}>
                {person.name}
              </Text>
              {person.role === "" ? null : (
                <Text style={styles.role} numberOfLines={1}>
                  {person.role}
                </Text>
              )}
            </View>
          </View>
        </Button>
      ))}
    </ScrollView>
  );
};

TheOnScreenStrip.displayName = "TheOnScreenStrip";

export { TheOnScreenStrip };
