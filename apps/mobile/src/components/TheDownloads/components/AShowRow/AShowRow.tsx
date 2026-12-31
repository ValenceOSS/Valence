import { ChevronRight } from "@keyline-icons/react-native";
import { StyleSheet, View } from "react-native";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AShowRowProps } from "@ValenceMobile/components/TheDownloads/components/AShowRow/AShowRow.types";

const POSTER_WIDE = 48;

const styles = StyleSheet.create({
  poster: { borderRadius: 8, height: POSTER_WIDE * 1.5, width: POSTER_WIDE },
  row: { alignItems: "center", flexDirection: "row", gap: 14, padding: 12, paddingRight: 16 },
  words: { flex: 1, gap: 4 },
});

/**
 * One programme with episodes downloaded, as a row of the shows downloaded that opens a page of
 * its episodes: its poster, its name, how many episodes and how much room they take, and a chevron.
 *
 * @param show - What the programme is called.
 * @param artwork - Its poster, or nothing where there is none.
 * @param facts - How many episodes are downloaded and how much room they take.
 * @param onPress - Told to open its episodes.
 */
const AShowRow = ({ show, artwork, facts, onPress }: AShowRowProps) => {
  const colours = useTheColours();

  return (
    <Button tone="bare" label={show} onPress={onPress}>
      <View style={styles.row}>
        {artwork === null ? (
          <View style={[styles.poster, { backgroundColor: colours.surfaceRaised }]} />
        ) : (
          <ARemotePicture
            style={[styles.poster, { backgroundColor: colours.surfaceRaised }]}
            uri={artwork}
          />
        )}

        <View style={styles.words}>
          <Words isStrong lines={2}>
            {show}
          </Words>
          <Words size="small" tone="muted" lines={1}>
            {facts}
          </Words>
        </View>

        <Icon of={ChevronRight} colour={colours.textMuted} size={18} />
      </View>
    </Button>
  );
};

AShowRow.displayName = "AShowRow";

export { AShowRow };
