import { Podcast } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { describeEpisode } from "@ValenceClient/podcasts/describeEpisode";
import { AMusicArt } from "@ValenceMobile/components/AMusicArt/AMusicArt";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import type { AEpisodeRowProps } from "@ValenceMobile/components/AEpisodeRow/AEpisodeRow.types";
import { t } from "@ValenceI18n/t";

const ART = 48;

const styles = StyleSheet.create({
  art: { borderRadius: 6, height: ART, overflow: "hidden", width: ART },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 8 },
  said: { flex: 1, gap: 2 },
});

/**
 * One podcast episode in a list, laid out as a song is: its artwork, its title, and when it came
 * out, how long it lasts and how much is left — with the show's name too where the list mixes shows.
 * Pressing it plays it from where this profile left off.
 *
 * @param episode - The episode.
 * @param namesShow - Whether to say which show it is from.
 * @param onPlay - Told to play it.
 */
const AEpisodeRow = ({ episode, namesShow, onPlay }: AEpisodeRowProps) => (
  <Button
    tone="bare"
    label={t("common.playTitle", { title: episode.title })}
    onPress={() => {
      onPlay(episode);
    }}
  >
    <View style={styles.row}>
      <View style={styles.art}>
        <AMusicArt artwork={episode.artworkUrl} standIn={Podcast} iconSize={20} />
      </View>
      <View style={styles.said}>
        <Words lines={2}>{episode.title}</Words>
        <Words size="small" tone="muted" lines={1}>
          {describeEpisode(episode, namesShow)}
        </Words>
      </View>
    </View>
  </Button>
);

AEpisodeRow.displayName = "AEpisodeRow";

export { AEpisodeRow };
