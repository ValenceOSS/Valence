import { StyleSheet, Text, View } from "react-native";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { ProgressLine } from "@ValenceTv/components/ProgressLine/ProgressLine";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ActionRowProps } from "@ValenceTv/components/ActionRow/ActionRow.types";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const ICON_SIZE = 30;

/**
 * One thing to do with a title, as a line in the list beneath its description: an icon and a few
 * words, quiet until the remote reaches it and then lit white, as the television's own apps list
 * what can be done with a title.
 *
 * Where carrying on is the thing to do, the line says how far through somebody is.
 *
 * @param label - What pressing it does.
 * @param detail - A quieter word after the label, where there is more to say about it.
 * @param note - A quieter line or two beneath the label, such as what a programme is about.
 * @param icon - What leads the line, or nothing for a line that keeps its place in a list beside
 *   lines that have one.
 * @param face - Somebody's face to lead the line in place of an icon, for a line about a person.
 * @param onPress - Told when it is pressed.
 * @param watchedFraction - How far through the title this viewer is, for the line that resumes it.
 * @param hasPreferredFocus - Whether the remote starts here.
 * @param isDisabled - Whether it is shown dimmed and the remote passes it by.
 */
const ActionRow = ({
  label,
  detail,
  note,
  icon,
  face,
  onPress,
  watchedFraction,
  hasPreferredFocus = false,
  isDisabled = false,
}: ActionRowProps) => (
  <Focusable
    label={detail === undefined ? label : `${label}, ${detail}`}
    onPress={onPress}
    hasPreferredFocus={hasPreferredFocus}
    isDisabled={isDisabled}
    scale={1}
    isAnchoredLeft
  >
    {(isFocused) => {
      const ink = isFocused ? tokens.colours.onWhite : tokens.colours.text;

      return (
        <View style={[styles.row, isFocused && styles.focused, isDisabled && styles.disabled]}>
          {face ??
            (icon === undefined ? (
              <View style={styles.blank} />
            ) : (
              <Icon of={icon} colour={ink} size={ICON_SIZE} />
            ))}

          {note === undefined ? (
            <Text numberOfLines={1} style={[styles.label, { color: ink }]}>
              {label}
            </Text>
          ) : (
            <View style={styles.lines}>
              <Text numberOfLines={1} style={[styles.labelLine, { color: ink }]}>
                {label}
              </Text>
              <Text
                numberOfLines={2}
                style={[styles.note, { color: isFocused ? ink : tokens.colours.muted }]}
              >
                {note}
              </Text>
            </View>
          )}

          {detail === undefined ? null : (
            <Text
              numberOfLines={1}
              style={[styles.detail, { color: isFocused ? ink : tokens.colours.muted }]}
            >
              {detail}
            </Text>
          )}

          {watchedFraction === undefined ? null : (
            <ProgressLine fraction={watchedFraction} isInline />
          )}
        </View>
      );
    }}
  </Focusable>
);

ActionRow.displayName = "ActionRow";

const styles = StyleSheet.create({
  row: {
    width: tokens.ACTION_WIDTH,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radii.sm,
  },
  focused: { backgroundColor: "#ffffff", borderRadius: tokens.radii.sm },
  disabled: { opacity: 0.5 },
  label: {
    fontFamily: FONT_FAMILIES.sans,
    flex: 1,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "500",
  },
  lines: { flex: 1, gap: 2 },
  labelLine: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "500",
  },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    flexShrink: 1,
    fontSize: tokens.type.small,
    ...lineOnAndroid(tokens.type.small),
  },
  blank: { width: ICON_SIZE, height: ICON_SIZE },
});

export { ActionRow };
