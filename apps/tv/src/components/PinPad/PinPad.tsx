import { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { HWEvent } from "react-native";
import { Delete } from "@keyline-icons/react-native";
import { Focusable } from "@ValenceTv/components/Focusable/Focusable";
import { Icon } from "@ValenceTv/components/Icon/Icon";
import { useRemote } from "@ValenceTv/remote/useRemote";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { PinPadProps } from "@ValenceTv/components/PinPad/PinPad.types";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"] as const;

const TYPED = new Set<string>(DIGITS);

const KEY = 88;

const FULL_AFTER = 180;

/**
 * Where a PIN is typed on the television: a box for each of its digits, a dot in each typed, and
 * beneath them a row of digits to move along with the remote, the way Apple TV asks for its own
 * passcodes, since most remotes have no numbers on them and going along a row is quicker than
 * moving about a grid. A remote that has numbers, and a delete key, types with those too. The key
 * the remote is on lights up as every other control does, and stays where it is while a PIN is
 * checked. The PIN is handed on the moment its last digit is in, once that digit's dot has had a
 * moment to show.
 *
 * @param value - The digits typed so far.
 * @param digits - How many digits a PIN has.
 * @param onValueChange - Told the digits as they change.
 * @param onFull - Told the PIN once all its digits are in.
 * @param isWrong - Whether the last PIN was wrong, edging the boxes in red.
 * @param isDisabled - Whether it ignores presses for now, while a PIN is being checked.
 * @param hasPreferredFocus - Whether the row's first key takes the focus as it appears.
 */
const PinPad = ({
  value,
  digits,
  onValueChange,
  onFull,
  isWrong,
  isDisabled,
  hasPreferredFocus,
}: PinPadProps) => {
  const filling = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (filling.current !== null) {
        clearTimeout(filling.current);
      }
    },
    [],
  );

  /**
   * Adds a digit, handing the PIN on once it is whole.
   *
   * @param digit - The digit pressed.
   */
  const press = (digit: string) => {
    if (isDisabled || filling.current !== null || value.length >= digits) {
      return;
    }

    const typed = value + digit;

    onValueChange(typed);

    if (typed.length === digits) {
      filling.current = setTimeout(() => {
        filling.current = null;
        onFull(typed);
      }, FULL_AFTER);
    }
  };

  /**
   * Takes the last digit typed off again.
   */
  const takeOneBack = () => {
    if (!isDisabled && filling.current === null) {
      onValueChange(value.slice(0, -1));
    }
  };

  /**
   * Types a digit pressed on the remote's own number keys, or takes one back on its delete key.
   *
   * @param event - The button pressed.
   */
  const hear = (event: HWEvent) => {
    if (TYPED.has(event.eventType)) {
      press(event.eventType);
    } else if (event.eventType === "delete") {
      takeOneBack();
    }
  };

  useRemote(hear);

  return (
    <View style={styles.whole}>
      <View
        style={styles.boxes}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {Array.from({ length: digits }, (_, at) => (
          <View
            key={at}
            style={[styles.box, at === value.length && styles.next, isWrong && styles.wrong]}
          >
            {at < value.length ? <View style={styles.dot} /> : null}
          </View>
        ))}
      </View>

      <View style={styles.keys}>
        {DIGITS.map((digit) => (
          <Focusable
            key={digit}
            label={digit}
            hasPreferredFocus={digit === "1" && hasPreferredFocus}
            onPress={() => {
              press(digit);
            }}
          >
            {(isFocused) => (
              <View style={[styles.key, isFocused && styles.keyFocused]}>
                <Text style={[styles.digit, isFocused && styles.digitFocused]}>{digit}</Text>
              </View>
            )}
          </Focusable>
        ))}

        <Focusable label={t("common.delete")} onPress={takeOneBack}>
          {(isFocused) => (
            <View style={[styles.key, isFocused && styles.keyFocused]}>
              <Icon
                of={Delete}
                size={36}
                colour={isFocused ? tokens.colours.onAccent : tokens.colours.text}
              />
            </View>
          )}
        </Focusable>
      </View>
    </View>
  );
};

PinPad.displayName = "PinPad";

const styles = StyleSheet.create({
  whole: { alignItems: "center", gap: tokens.space.lg },
  boxes: { flexDirection: "row", gap: tokens.space.sm },
  box: {
    alignItems: "center",
    justifyContent: "center",
    width: 80,
    height: 96,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.16)",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  next: { borderColor: tokens.colours.text },
  wrong: { borderColor: tokens.colours.danger },
  dot: { width: 20, height: 20, borderRadius: 10, backgroundColor: tokens.colours.text },
  keys: { flexDirection: "row", gap: tokens.space.sm },
  key: {
    alignItems: "center",
    justifyContent: "center",
    width: KEY,
    height: KEY,
    borderRadius: KEY / 2,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  keyFocused: { backgroundColor: tokens.colours.text },
  digit: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    lineHeight: lineFor(tokens.type.heading),
    fontWeight: "500",
  },
  digitFocused: { color: tokens.colours.onAccent },
});

export { PinPad };
