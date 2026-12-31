import { StyleSheet, Text, View } from "react-native";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { Button } from "@ValenceMobile/components/Button/Button";
import { asAClock } from "@ValenceMobile/components/Watching/asAClock";
import { Words } from "@ValenceMobile/components/Words/Words";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { AChapterLineProps } from "@ValenceMobile/components/AChapterLine/AChapterLine.types";

const HEARD_DIMS_TO = 0.45;

const styles = StyleSheet.create({
  bar: { borderRadius: 2, height: 3, overflow: "hidden" },
  filled: { height: "100%" },
  number: { fontFamily: FONTS.sans.medium, fontSize: 15, fontVariant: ["tabular-nums"], width: 28 },
  row: {
    alignItems: "center",
    borderRadius: 14,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  said: { flex: 1, gap: 8 },
});

/**
 * One chapter of an audiobook in a list: its number, its name and how long it lasts. The one the
 * listener is in is lit on a soft panel with a bar of how far into it they have got and how long is
 * left of it, and those already heard are dimmed. Pressing one goes to its start.
 *
 * @param number - Where it comes in the book, counting from one.
 * @param title - What it is called.
 * @param label - What a screen reader says pressing it does, where that is more than its name.
 * @param lasts - How long it lasts, in seconds.
 * @param heard - How far into it the book has got, in seconds.
 * @param isCurrent - Whether it is the one the listener is in.
 * @param onChosen - Told it was pressed.
 */
const AChapterLine = ({
  number,
  title,
  label = title,
  lasts,
  heard,
  isCurrent,
  onChosen,
}: AChapterLineProps) => {
  const colours = useTheColours();
  const isHeard = !isCurrent && heard > 0 && heard >= lasts;
  const share = lasts > 0 ? Math.min(Math.max(heard / lasts, 0), 1) : 0;

  return (
    <Button tone="bare" label={label} isChosen={isCurrent} onPress={onChosen}>
      <View
        style={[
          styles.row,
          isCurrent && { backgroundColor: withAlpha(colours.text, 0.1) },
          isHeard && { opacity: HEARD_DIMS_TO },
        ]}
      >
        <Text style={[styles.number, { color: isCurrent ? colours.text : colours.textMuted }]}>
          {number.toString()}
        </Text>
        <View style={styles.said}>
          <Words lines={1} isStrong={isCurrent}>
            {title}
          </Words>
          {isCurrent ? (
            <View style={[styles.bar, { backgroundColor: withAlpha(colours.text, 0.18) }]}>
              <View
                style={[
                  styles.filled,
                  { backgroundColor: colours.text, width: `${(share * 100).toString()}%` },
                ]}
              />
            </View>
          ) : null}
        </View>
        <Words size="small" tone="muted">
          {isCurrent ? `−${asAClock(Math.max(lasts - heard, 0))}` : asAClock(lasts)}
        </Words>
      </View>
    </Button>
  );
};

AChapterLine.displayName = "AChapterLine";

export { AChapterLine };
