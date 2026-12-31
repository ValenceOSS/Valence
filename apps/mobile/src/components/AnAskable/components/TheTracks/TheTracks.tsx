import { StyleSheet, Text, View } from "react-native";
import { Words } from "@ValenceMobile/components/Words/Words";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { APreviewButton } from "@ValenceMobile/components/APreviewButton/APreviewButton";
import { useStopsPreviewsOnLeaving } from "@ValenceClient/music/useStopsPreviewsOnLeaving";
import type { TheTracksProps } from "@ValenceMobile/components/AnAskable/components/TheTracks/TheTracks.types";
import { Download } from "@keyline-icons/react-native";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { t } from "@ValenceI18n/t";

const styles = StyleSheet.create({
  number: {
    fontFamily: FONTS.sans.semibold,
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    width: 26,
  },
  place: { alignItems: "flex-start", justifyContent: "center", width: 30 },
  row: { alignItems: "center", flexDirection: "row", gap: 10, paddingVertical: 7 },
  seconds: { fontFamily: FONTS.sans.medium, fontSize: 13, fontVariant: ["tabular-nums"] },
  title: { flex: 1, fontFamily: FONTS.sans.semibold, fontSize: 15 },
  whole: { gap: 2 },
});

/**
 * An album's songs, numbered and timed, each with a short preview to play in place of its number
 * where Deezer has one, split by disc where there is more than one, with the label it came out on beneath — so
 * somebody can see and hear what they are asking for before they ask. Each song can be requested on
 * its own, where that may be done.
 *
 * @param tracks - The songs, in order.
 * @param label - The label it came out on, where it is known.
 * @param onRequest - Requests a song on its own, where somebody may.
 */
const TheTracks = ({ tracks, label, onRequest }: TheTracksProps) => {
  const colours = useTheColours();

  useStopsPreviewsOnLeaving();
  const discs = [...new Set(tracks.map((track) => track.disc))];

  return (
    <View style={styles.whole}>
      <Words size="heading">{t("common.songs2")}</Words>

      {discs.map((disc) => (
        <View key={disc}>
          {discs.length < 2 ? null : (
            <Words size="small" tone="muted">
              {t("screens.albumTracks.discNumber", { number: disc.toString() })}
            </Words>
          )}

          {tracks
            .filter((track) => track.disc === disc)
            .map((track) => (
              <View key={`${disc.toString()}-${track.number.toString()}`} style={styles.row}>
                <View style={styles.place}>
                  <APreviewButton
                    src={track.previewUrl ?? null}
                    title={track.title}
                    over="number"
                    otherwise={
                      <Text style={[styles.number, { color: colours.textMuted }]}>
                        {track.number}
                      </Text>
                    }
                  />
                </View>
                <Text style={[styles.title, { color: colours.text }]} numberOfLines={1}>
                  {track.title}
                </Text>
                {track.seconds === null ? null : (
                  <Text style={[styles.seconds, { color: colours.textMuted }]}>
                    {formatDuration(track.seconds)}
                  </Text>
                )}
                {onRequest === undefined ? null : (
                  <Button
                    tone="bare"
                    label={t("common.requestTitle", { title: track.title })}
                    onPress={() => {
                      onRequest(track);
                    }}
                  >
                    <Icon of={Download} size={20} colour={colours.text} />
                  </Button>
                )}
              </View>
            ))}
        </View>
      ))}

      {label === null ? null : (
        <Words size="small" tone="muted">
          {label}
        </Words>
      )}
    </View>
  );
};

TheTracks.displayName = "TheTracks";

export { TheTracks };
