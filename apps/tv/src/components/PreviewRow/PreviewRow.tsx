import { Pause, Play } from "@keyline-icons/react-native/fill";
import { StyleSheet, Text, View } from "react-native";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { usePreview } from "@ValenceClient/music/usePreview";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { PreviewRowProps } from "@ValenceTv/components/PreviewRow/PreviewRow.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import { t } from "@ValenceI18n/t";

/**
 * A song in a list that the library does not have, drawn muted among the ones it does. Where Deezer
 * has a preview of it, the remote lands on the row and pressing it plays the preview in place
 * of the music, or stops it, its Preview mark filling from the left as it plays; where there is no
 * preview the row is only words, and the remote passes it by.
 *
 * @param title - The song.
 * @param artist - Who it is by.
 * @param seconds - How long it runs, where that is known.
 * @param previewUrl - Where its preview plays from, where there is one.
 */
const PreviewRow = ({ title, artist, seconds, previewUrl }: PreviewRowProps) => {
  const preview = usePreview(previewUrl);
  const line = (isFocused: boolean) => {
    const ink = isFocused ? tokens.colours.onWhite : tokens.colours.muted;

    return (
      <View style={[styles.row, isFocused && styles.focused]}>
        <View style={styles.place}>
          {preview.isAvailable ? (
            <Icon of={preview.isPlaying ? Pause : Play} size={20} colour={ink} />
          ) : null}
        </View>

        <View style={styles.words}>
          <Text numberOfLines={1} style={[styles.title, { color: ink }]}>
            {title}
          </Text>
          <Text numberOfLines={1} style={[styles.detail, { color: ink }]}>
            {t("common.artistNotInYourLibrary", { artist })}
          </Text>
        </View>

        {preview.isAvailable ? (
          <View style={[styles.pill, { borderColor: ink }]}>
            {preview.isPlaying ? (
              <View testID="preview-progress" style={styles.filling}>
                <View style={[styles.filled, { backgroundColor: ink, flex: preview.progress }]} />
                <View style={{ flex: 1 - preview.progress }} />
              </View>
            ) : null}
            <Text style={[styles.mark, { color: ink }]}>
              {t("screens.adminArea.mediaTitlePage.showInTheApp")}
            </Text>
          </View>
        ) : null}

        <Text style={[styles.length, { color: ink }]}>
          {seconds === null ? "" : formatDuration(seconds)}
        </Text>
      </View>
    );
  };

  if (!preview.isAvailable) {
    return line(false);
  }

  return (
    <Focusable
      label={
        preview.isPlaying
          ? t("screens.previewButton.stopThePreviewOf", { title })
          : t("screens.previewButton.playAPreviewOf", { title })
      }
      scale={1}
      onPress={preview.toggle}
    >
      {line}
    </Focusable>
  );
};

PreviewRow.displayName = "PreviewRow";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radii.lg,
  },
  focused: { backgroundColor: "#ffffff", borderRadius: tokens.radii.lg },
  place: { width: 48, alignItems: "center" },
  words: { flex: 2, gap: 2 },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  pill: {
    borderRadius: 999,
    borderWidth: 2,
    overflow: "hidden",
    paddingHorizontal: tokens.space.md,
    paddingVertical: 4,
  },
  filling: { bottom: 0, flexDirection: "row", left: 0, position: "absolute", right: 0, top: 0 },
  filled: { opacity: 0.25 },
  mark: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontWeight: "600",
  },
  length: {
    fontFamily: FONT_FAMILIES.sans,
    width: 100,
    textAlign: "right",
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
    fontVariant: ["tabular-nums"],
  },
});

export { PreviewRow };
