import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@ValenceMobile/components/Button/Button";
import { MarkedWords } from "@ValenceMobile/components/MarkedWords/MarkedWords";
import { FONTS } from "@ValenceNative/theme/FONTS";
import type { TheNoticeProps } from "@ValenceMobile/components/TheNotice/TheNotice.types";
import { t } from "@ValenceI18n/t";

const OVER_THE_PICTURE = "#ffffff";

const BEHIND_IT = "rgba(20, 20, 20, 0.88)";

const styles = StyleSheet.create({
  dismiss: {
    includeFontPadding: false,
    color: OVER_THE_PICTURE,
    fontSize: 14,
    fontFamily: FONTS.sans.semibold,
    opacity: 0.75,
  },
  act: {
    includeFontPadding: false,
    color: OVER_THE_PICTURE,
    fontSize: 14,
    fontFamily: FONTS.sans.semibold,
  },
  place: { alignItems: "center", left: 0, position: "absolute", right: 0 },
  said: {
    includeFontPadding: false,
    color: OVER_THE_PICTURE,
    flexShrink: 1,
    fontFamily: FONTS.sans.semibold,
    fontSize: 15,
  },
  sitting: {
    alignItems: "center",
    backgroundColor: BEHIND_IT,
    borderColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 16,
    maxWidth: 560,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
});

/**
 * Something whoever runs the server has said to this viewer, held over the picture until they
 * dismiss it — why the film paused, or a message of their own.
 *
 * @param says - What was said.
 * @param isFormatted - Whether what was said carries formatting to draw, as an announcement does.
 * @param onDismiss - Told it has been read.
 * @param action - Something to do about it, offered beside the dismissal, where there is one.
 */
const TheNotice = ({ says, isFormatted = false, onDismiss, action }: TheNoticeProps) => {
  const room = useSafeAreaInsets();

  return (
    <View style={[styles.place, { top: Math.max(room.top, 16) + 8 }]} pointerEvents="box-none">
      <View style={styles.sitting}>
        {isFormatted ? (
          <MarkedWords text={says} style={styles.said} />
        ) : (
          <Text style={styles.said}>{says}</Text>
        )}
        {action === undefined ? null : (
          <Button tone="bare" label={action.label} onPress={action.onPress}>
            <Text style={styles.act}>{action.label}</Text>
          </Button>
        )}
        <Button tone="bare" label={t("common.dismiss")} onPress={onDismiss}>
          <Text style={styles.dismiss}>{t("common.dismiss")}</Text>
        </Button>
      </View>
    </View>
  );
};

TheNotice.displayName = "TheNotice";

export { TheNotice };
