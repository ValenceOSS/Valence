import { StyleSheet, Text, View } from "react-native";
import { ChevronRight } from "@keyline-icons/react-native";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { OVER_THE_LIGHTS } from "@ValenceTv/theme/OVER_THE_LIGHTS";
import { tokens } from "@ValenceTv/theme/tokens";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { SettingRowProps } from "@ValenceTv/components/SettingRow/SettingRow.types";

const ICON = 32;

/**
 * One row of a group of settings, laid out as the phone's are: its icon, what it is with a short
 * line under it where what it does needs saying, how it stands now or how many things are waiting
 * in it, and an arrow where pressing it opens something rather than changing it there and then. The
 * row the remote is on turns white; a row that is showing its page beside the list keeps a softer
 * fill while the remote is on that page.
 *
 * @param label - What the row is.
 * @param icon - Its icon.
 * @param hint - A short line under it saying what it does.
 * @param detail - How it stands now.
 * @param count - How many things are waiting in what it opens, drawn as a pill.
 * @param isSet - Whether it is turned on or set to something, which says how it stands more
 *   strongly.
 * @param opensAList - Whether pressing it opens something, which draws the arrow.
 * @param isDanger - Whether it does something that cannot be taken back, such as signing out.
 * @param isMarked - Whether it is the one whose page is showing.
 * @param onPress - Told when it is pressed.
 * @param onFocus - Told when the remote lands on it.
 * @param ref - Handed the row, for the remote to go back to.
 */
const SettingRow = ({
  label,
  icon,
  hint,
  detail,
  count = 0,
  isSet = false,
  opensAList = false,
  isDanger = false,
  isMarked = false,
  onPress,
  onFocus,
  ref,
}: SettingRowProps) => (
  <Focusable
    ref={ref}
    label={[label, hint, detail].filter((part) => part !== undefined).join(", ")}
    scale={1}
    onPress={onPress}
    {...(onFocus === undefined ? {} : { onFocus })}
  >
    {(isFocused) => {
      const ink = isFocused
        ? tokens.colours.onWhite
        : isDanger
          ? tokens.colours.danger
          : tokens.colours.text;
      const quiet = isFocused ? tokens.colours.onWhite : OVER_THE_LIGHTS.color;

      return (
        <View style={[styles.row, isMarked && styles.marked, isFocused && styles.focused]}>
          {icon === undefined ? null : <Icon of={icon} size={ICON} colour={ink} />}

          <View style={styles.words}>
            <Text numberOfLines={1} style={[styles.label, { color: ink }]}>
              {label}
            </Text>

            {hint === undefined ? null : (
              <Text numberOfLines={2} style={[styles.hint, { color: quiet }]}>
                {hint}
              </Text>
            )}
          </View>

          {detail === undefined ? null : (
            <Text
              numberOfLines={1}
              style={[styles.detail, isSet && styles.set, { color: isSet ? ink : quiet }]}
            >
              {detail}
            </Text>
          )}

          {count > 0 ? (
            <View style={[styles.count, isFocused && styles.countFocused]}>
              <Text style={[styles.number, { color: ink }]}>{count.toString()}</Text>
            </View>
          ) : null}

          {opensAList ? <Icon of={ChevronRight} size={28} colour={quiet} /> : null}
        </View>
      );
    }}
  </Focusable>
);

SettingRow.displayName = "SettingRow";

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.space.sm,
    minHeight: 80,
    paddingHorizontal: tokens.space.md,
    paddingVertical: tokens.space.xs,
  },
  marked: { backgroundColor: "rgba(255,255,255,0.12)" },
  focused: { backgroundColor: "#ffffff" },
  words: { flex: 1, gap: 2 },
  label: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.body,
    lineHeight: lineFor(tokens.type.body),
    fontWeight: "500",
  },
  hint: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small - 4,
    lineHeight: lineFor(tokens.type.small - 4),
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    flexShrink: 1,
    maxWidth: "50%",
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    fontVariant: ["tabular-nums"],
  },
  set: { fontWeight: "700" },
  count: {
    minWidth: 40,
    alignItems: "center",
    paddingHorizontal: tokens.space.xs,
    borderRadius: tokens.radii.round,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  countFocused: { backgroundColor: "rgba(0,0,0,0.1)" },
  number: {
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small,
    lineHeight: lineFor(tokens.type.small),
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
});

export { SettingRow };
