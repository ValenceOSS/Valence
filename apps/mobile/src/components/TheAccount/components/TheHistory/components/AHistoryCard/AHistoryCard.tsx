import { StyleSheet, View } from "react-native";
import { Bin } from "@keyline-icons/react-native";
import { Play } from "@keyline-icons/react-native/fill";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { Button } from "@ValenceMobile/components/Button/Button";
import { HowFar } from "@ValenceMobile/components/HowFar/HowFar";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { Words } from "@ValenceMobile/components/Words/Words";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import type { AHistoryCardProps } from "@ValenceMobile/components/TheAccount/components/TheHistory/components/AHistoryCard/AHistoryCard.types";
import { t } from "@ValenceI18n/t";

const POSTER_WIDE = 88;

const styles = StyleSheet.create({
  actions: { alignItems: "center", flexDirection: "row", gap: 8 },
  card: { borderRadius: 20, flexDirection: "row", gap: 14, padding: 12 },
  forget: { padding: 10 },
  poster: { borderRadius: 12, height: POSTER_WIDE * 1.5, width: POSTER_WIDE },
  top: { gap: 2 },
  words: { flex: 1, gap: 8, justifyContent: "space-between" },
});

/**
 * One thing from the history, drawn as a request is: its poster or cover on a card, its name and
 * the episode or chapter under it, when it was watched or read and how much, how far through it is
 * where it can be carried on, and a button to carry on — or start again — beside a way to forget it.
 *
 * @param name - What it is.
 * @param under - The episode or chapter, where it is one.
 * @param said - When, and how much.
 * @param artwork - Where its poster or cover is, where it has one.
 * @param fraction - How far through it is, where it can be carried on.
 * @param action - What the button says.
 * @param onAction - Told to carry on with it.
 * @param onForget - Told to forget it.
 */
const AHistoryCard = ({
  name,
  under,
  said,
  artwork,
  fraction,
  action,
  onAction,
  onForget,
}: AHistoryCardProps) => {
  const colours = useTheColours();
  const cardColour = colours.surface === theColours.dark.surface ? "#1c1c1e" : "#ffffff";

  return (
    <View style={[styles.card, { backgroundColor: cardColour }]}>
      <View style={[styles.poster, { backgroundColor: withAlpha(colours.text, 0.08) }]}>
        {artwork === null ? null : (
          <ARemotePicture uri={artwork} style={styles.poster} onMissing={() => undefined} />
        )}
      </View>

      <View style={styles.words}>
        <View style={styles.top}>
          <Words size="heading" lines={1}>
            {name}
          </Words>
          {under === null ? null : (
            <Words tone="muted" lines={1}>
              {under}
            </Words>
          )}
          <Words size="small" tone="muted" lines={1}>
            {said}
          </Words>
        </View>

        {fraction === null ? null : (
          <HowFar fraction={fraction} label={t("common.howFarThroughTitle", { title: name })} />
        )}

        <View style={styles.actions}>
          <Button tone="bright" icon={Play} onPress={onAction}>
            {action}
          </Button>
          <Button tone="bare" label={t("common.forgetName", { name })} onPress={onForget}>
            <View style={styles.forget}>
              <Icon of={Bin} size={18} colour={colours.textMuted} />
            </View>
          </Button>
        </View>
      </View>
    </View>
  );
};

AHistoryCard.displayName = "AHistoryCard";

export { AHistoryCard };
