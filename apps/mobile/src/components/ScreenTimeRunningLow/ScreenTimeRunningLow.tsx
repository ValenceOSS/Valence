import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import { TheNotice } from "@ValenceMobile/components/TheNotice/TheNotice";
import type { ScreenTimeRunningLowProps } from "@ValenceMobile/components/ScreenTimeRunningLow/ScreenTimeRunningLow.types";
import { t } from "@ValenceI18n/t";

const LINGERS_MS = 10_000;

/**
 * Says, at the top of whatever the phone is showing, that the last five minutes of screen time have
 * begun, in the note the player holds a message from the server in, until it is dismissed or has
 * been up long enough to be read. A screen reader says it aloud as it appears.
 *
 * @param onGone - Told once it is dismissed or has gone by itself.
 */
const ScreenTimeRunningLow = ({ onGone }: ScreenTimeRunningLowProps) => {
  const latest = useRef(onGone);
  const isSaid = useRef(false);

  useEffect(() => {
    latest.current = onGone;
  });

  useEffect(() => {
    if (!isSaid.current) {
      isSaid.current = true;
      AccessibilityInfo.announceForAccessibility(
        t("screens.screenTime.fiveMinutesOfScreenTimeLeft"),
      );
    }

    const goes = setTimeout(() => {
      latest.current();
    }, LINGERS_MS);

    return () => {
      clearTimeout(goes);
    };
  }, []);

  return (
    <TheNotice says={t("screens.screenTime.fiveMinutesOfScreenTimeLeft")} onDismiss={onGone} />
  );
};

ScreenTimeRunningLow.displayName = "ScreenTimeRunningLow";

export { ScreenTimeRunningLow };
