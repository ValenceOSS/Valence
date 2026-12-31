import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Plus } from "@keyline-icons/react-native";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { Button } from "@ValenceTv/components/Button/Button";
import { Face } from "@ValenceTv/components/Face/Face";
import { WayInBackdrop } from "@ValenceTv/components/WayInBackdrop/WayInBackdrop";
import { MoreTime } from "@ValenceTv/screens/SignedIn/components/ScreenTimeIsUp/components/MoreTime/MoreTime";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ScreenTimeIsUpProps } from "@ValenceTv/screens/SignedIn/components/ScreenTimeIsUp/ScreenTimeIsUp.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const FACE_SIZE = 200;

const RING = 10;

/**
 * What covers the whole television once the profile watching has used its screen time for the day,
 * or it is bedtime, lit as the way in is, in their colour: their face round in a ring of glass, as
 * the phone and the web show it, what has happened and when it ends, and the
 * way to switch to somebody else, where the remote starts — and, where the account's owner has a
 * PIN, a way for them to give more time there and then. Coming back from giving time puts the
 * remote back on the button that opened it.
 *
 * @param standing - Where the profile stands with its screen time.
 * @param watcher - Who is watching, for their face and the colour behind it.
 * @param onSwitchProfile - Told to let go of the profile, so the television asks who is watching.
 */
const ScreenTimeIsUp = ({ standing, watcher, onSwitchProfile }: ScreenTimeIsUpProps) => {
  const [isAsking, setIsAsking] = useState(false);
  const [hasAsked, setHasAsked] = useState(false);
  const isBedtime = standing.state === "bedtime";

  const stopAsking = useCallback(() => {
    setIsAsking(false);
  }, []);

  return (
    <View style={styles.screen}>
      <WayInBackdrop tint={watcher?.colour ?? null} />

      <View style={styles.side}>
        {watcher === null ? null : (
          <View style={styles.ring}>
            <Face profile={watcher} size={FACE_SIZE} />
          </View>
        )}

        <View style={styles.said}>
          <Text style={styles.heading}>
            {isBedtime
              ? t("screens.screenTime.itIsBedtime")
              : t("screens.screenTime.thatIsItForToday")}
          </Text>

          <Text style={styles.note}>
            {isBedtime && standing.bedtime !== null
              ? t("screens.screenTime.bedtimeEndsAtTime", {
                  time: clockTimeOf(standing.bedtime.until),
                })
              : t("screens.screenTime.screenTimeStartsAgainTomorrow")}
          </Text>
        </View>

        {isAsking ? (
          <MoreTime onCancel={stopAsking} />
        ) : (
          <View style={styles.ways}>
            <Button
              label={t("screens.appShell.switchProfile")}
              variant="confirm"
              isWide
              hasPreferredFocus={!hasAsked || !standing.mayAskForMore}
              onPress={onSwitchProfile}
            />

            {standing.mayAskForMore ? (
              <Button
                label={t("phone.theScreenTime.addTime")}
                icon={Plus}
                isIconAfter
                variant="soft"
                isWide
                hasPreferredFocus={hasAsked}
                onPress={() => {
                  setHasAsked(true);
                  setIsAsking(true);
                }}
              />
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
};

ScreenTimeIsUp.displayName = "ScreenTimeIsUp";

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.space.xl,
    backgroundColor: tokens.colours.canvas,
  },
  side: { minWidth: 860, alignItems: "center", gap: tokens.space.lg },
  ring: {
    padding: RING,
    borderRadius: FACE_SIZE / 2 + RING,
    borderWidth: 2,
    borderColor: withAlpha(tokens.colours.text, 0.32),
    backgroundColor: withAlpha(tokens.colours.text, 0.12),
  },
  said: { alignItems: "center", gap: tokens.space.sm },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    lineHeight: 92,
    fontWeight: "700",
    letterSpacing: -1,
    textAlign: "center",
  },
  note: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    lineHeight: 40,
    textAlign: "center",
  },
  ways: { alignSelf: "stretch", gap: tokens.space.md },
});

export { ScreenTimeIsUp };
