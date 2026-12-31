import { getStringAsync, hasStringAsync } from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AccessibilityInfo, AppState, StyleSheet, View } from "react-native";
import { Words } from "@ValenceMobile/components/Words/Words";
import { PIN_DIGITS } from "@ValenceContracts/constants/PIN_DIGITS";
import { APinBoxes } from "@ValenceMobile/components/APinEntry/components/APinBoxes/APinBoxes";
import { APinPad } from "@ValenceMobile/components/APinEntry/components/APinPad/APinPad";
import type { APinEntryProps } from "@ValenceMobile/components/APinEntry/APinEntry.types";
import { useIsShortScreen } from "@ValenceMobile/hooks/useIsShortScreen";

const FULL_AFTER = 180;

const styles = StyleSheet.create({
  problem: { minHeight: 20 },
  said: { alignItems: "center", gap: 16 },
  shortSaid: { gap: 8 },
  whole: { alignItems: "center", alignSelf: "stretch", gap: 18 },
  shortWhole: { gap: 10 },
});

/**
 * Where a PIN is typed on the phone: its four boxes, and beneath them a pad drawn on the page
 * rather than the system's keyboard, as a phone's own lock screen asks for its passcode. The PIN is
 * sent the moment its fourth digit is in, once that digit's dot has had a moment to show.
 *
 * A wrong PIN shakes the row and turns its edges red with the buzz a phone gives when something
 * failed, and the error is said aloud; the caller clears the digits so the next try starts at
 * once. A right one swells the dots one after another with the tap a phone gives when something
 * worked. The pad takes no digits while a PIN is being checked.
 *
 * @param label - What the PIN is for.
 * @param value - The digits typed so far.
 * @param onValueChange - Told the digits as they change.
 * @param onFull - Told the PIN once all its digits are in.
 * @param error - What was wrong, or nothing.
 * @param wrongs - How many times a PIN was wrong, each one since it opened shaking the row.
 * @param isAccepted - Whether the PIN was right.
 * @param isBusy - Whether a PIN is being checked.
 * @param digits - How many digits it takes: a PIN's four, or the six of a code.
 * @param isShown - Whether the digits are shown as they are typed, for a code that is not kept
 *   secret.
 * @param canPaste - Whether digits copied elsewhere, such as a code from an authenticator app, can
 *   be pasted in at once: by a key on the pad, and of themselves as it opens and whenever somebody
 *   comes back to the app, when what was copied is a whole code.
 * @param corner - Something else to do, written in the pad's empty corner.
 */
const APinEntry = ({
  label,
  value,
  onValueChange,
  onFull,
  error,
  wrongs,
  isAccepted,
  isBusy,
  digits = PIN_DIGITS,
  isShown = false,
  canPaste = false,
  corner,
}: APinEntryProps) => {
  const filling = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pastedAlready = useRef<string | null>(null);
  const isClosed = isBusy || isAccepted;
  const isShort = useIsShortScreen();
  const [wrongsBefore] = useState(wrongs);
  const newWrongs = Math.max(0, wrongs - wrongsBefore);

  useEffect(() => {
    if (newWrongs > 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [newWrongs]);

  useEffect(() => {
    if (isAccepted) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  }, [isAccepted]);

  useEffect(() => {
    if (error !== null) {
      AccessibilityInfo.announceForAccessibility(error);
    }
  }, [error]);

  useEffect(
    () => () => {
      if (filling.current !== null) {
        clearTimeout(filling.current);
      }
    },
    [],
  );

  /**
   * Takes the digits typed so far, and hands them on a moment after the last one is in, so it is
   * seen to fill before it is checked.
   *
   * @param typed - The digits.
   */
  const take = (typed: string) => {
    onValueChange(typed);

    if (typed.length === digits) {
      filling.current = setTimeout(() => {
        filling.current = null;
        onFull(typed);
      }, FULL_AFTER);
    }
  };

  const fromTheClipboard = useEffectEvent(async () => {
    if (!canPaste || isClosed || filling.current !== null || !(await hasStringAsync())) {
      return;
    }

    const copied = (await getStringAsync()).replaceAll(/\s/gu, "");

    if (copied.length !== digits || /\D/u.test(copied) || copied === pastedAlready.current) {
      return;
    }

    pastedAlready.current = copied;
    take(copied);
  });

  useEffect(() => {
    void fromTheClipboard();

    const watching = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void fromTheClipboard();
      }
    });

    return () => {
      watching.remove();
    };
  }, []);

  return (
    <View style={[styles.whole, isShort && styles.shortWhole]}>
      <View style={[styles.said, isShort && styles.shortSaid]}>
        <Words size="small" isStrong isCentred>
          {label}
        </Words>

        <APinBoxes
          typed={value.length}
          isWrong={error !== null}
          isAccepted={isAccepted}
          wrongs={newWrongs}
          digits={digits}
          {...(isShown ? { shown: value } : {})}
        />
      </View>

      <View style={styles.problem}>
        {error === null ? null : (
          <Words tone="danger" isCentred>
            {error}
          </Words>
        )}
      </View>

      <APinPad
        isDisabled={isClosed}
        onDigit={(digit) => {
          if (value.length >= digits || filling.current !== null) {
            return;
          }

          take(value + digit);
        }}
        onDelete={() => {
          if (filling.current === null) {
            onValueChange(value.slice(0, -1));
          }
        }}
        onClear={() => {
          if (filling.current === null) {
            onValueChange("");
          }
        }}
        corner={corner}
        {...(canPaste
          ? {
              onPaste: () => {
                void getStringAsync().then((copied) => {
                  const pasted = copied.replaceAll(/\D/gu, "").slice(0, digits);

                  if (pasted !== "" && filling.current === null) {
                    take(pasted);
                  }
                });
              },
            }
          : {})}
      />
    </View>
  );
};

APinEntry.displayName = "APinEntry";

export { APinEntry };
