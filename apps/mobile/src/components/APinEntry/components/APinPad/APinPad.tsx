import { ClipboardPaste, Delete } from "@keyline-icons/react-native";
import { StyleSheet, Text, View } from "react-native";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { t } from "@ValenceI18n/t";
import { APinKey } from "@ValenceMobile/components/APinEntry/components/APinPad/components/APinKey/APinKey";
import { PIN_KEY_SIDE } from "@ValenceMobile/components/APinEntry/components/APinPad/components/APinKey/PIN_KEY_SIDE";
import { useIsShortScreen } from "@ValenceMobile/hooks/useIsShortScreen";
import type { APinPadProps } from "@ValenceMobile/components/APinEntry/components/APinPad/APinPad.types";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";

const SHORT_KEY_SIDE = 56;

const SHRINKS_TO = 0.75;

const ROWS = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
] as const;

const styles = StyleSheet.create({
  digit: { fontFamily: FONTS.sans.medium, fontSize: 30, letterSpacing: -0.5 },
  shortDigit: { fontSize: 26 },
  corner: { fontFamily: FONTS.sans.medium, fontSize: 12, lineHeight: 15, textAlign: "center" },
  pad: { alignItems: "center", gap: 12 },
  shortPad: { gap: 8 },
  row: { flexDirection: "row", gap: 26 },
});

/**
 * The pad a PIN is typed on, drawn on the page rather than the system's keyboard, as a phone's own
 * lock screen does: one to nine in three rows, and beneath them nought and the key that takes the
 * last digit away, which clears every digit when held. On a short screen its keys are drawn
 * smaller, so the whole pad fits with what is above it.
 *
 * @param onDigit - Told a digit was pressed.
 * @param onDelete - Told to take the last digit away.
 * @param onClear - Told to take every digit away.
 * @param isDisabled - Whether it takes no digits for now, while a PIN is being checked.
 * @param onPaste - Told to take the digits copied, where there may be some: a key of its own in
 *   the corner the pad otherwise leaves empty.
 * @param corner - Something else to do, written in that corner where nothing is pasted, as the
 *   phone's own passcode screen puts its own there, for a screen too short for it beneath.
 */
const APinPad = ({ onDigit, onDelete, onClear, isDisabled, onPaste, corner }: APinPadProps) => {
  const colours = useTheColours();
  const isShort = useIsShortScreen();
  const larger = useHowLargeToDraw();
  const side = (isShort ? SHORT_KEY_SIDE : PIN_KEY_SIDE) * larger;

  /**
   * Draws the key for one digit.
   *
   * @param digit - The digit.
   * @returns Its key.
   */
  const digitKey = (digit: number) => (
    <APinKey
      key={digit}
      label={digit.toString()}
      tone="digit"
      side={side}
      isDisabled={isDisabled}
      onPress={() => {
        onDigit(digit.toString());
      }}
    >
      <Text style={[[styles.digit, isShort && styles.shortDigit], { color: colours.text }]}>
        {digit.toString()}
      </Text>
    </APinKey>
  );

  return (
    <View style={[styles.pad, isShort && styles.shortPad]}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map(digitKey)}
        </View>
      ))}

      <View style={styles.row}>
        {onPaste === undefined && corner !== undefined ? (
          <APinKey
            label={corner.label}
            tone="plain"
            side={side}
            isDisabled={isDisabled}
            onPress={corner.onPress}
          >
            <Text
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={SHRINKS_TO}
              style={[styles.corner, { color: colours.text, width: side }]}
            >
              {corner.label}
            </Text>
          </APinKey>
        ) : onPaste === undefined ? (
          <View style={{ height: side, width: side }} />
        ) : (
          <APinKey
            label={t("common.paste")}
            tone="plain"
            side={side}
            isDisabled={isDisabled}
            onPress={onPaste}
          >
            <Icon of={ClipboardPaste} size={26} colour={colours.text} />
          </APinKey>
        )}

        {digitKey(0)}

        <APinKey
          label={t("common.delete")}
          tone="plain"
          side={side}
          isDisabled={isDisabled}
          onPress={onDelete}
          onLongPress={onClear}
          heldLabel={t("common.clear")}
        >
          <Icon of={Delete} size={28} colour={colours.text} />
        </APinKey>
      </View>
    </View>
  );
};

APinPad.displayName = "APinPad";

export { APinPad };
