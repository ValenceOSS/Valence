import { useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import * as Haptics from "expo-haptics";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { Words } from "@ValenceMobile/components/Words/Words";
import { ARowSlot } from "@ValenceMobile/components/AWhoIsWatching/components/AFaceRow/components/ARowSlot/ARowSlot";
import { t } from "@ValenceI18n/t";
import type { AFaceRowProps } from "@ValenceMobile/components/AWhoIsWatching/components/AFaceRow/AFaceRow.types";
import { useNarrowSide } from "@ValenceMobile/components/Screen/useNarrowSide";
import { useHowLargeToDraw } from "@ValenceMobile/hooks/useHowLargeToDraw";

const FACE_SIDE = 168;

const SLOT_SHARE = 0.38;

const styles = StyleSheet.create({
  named: { alignItems: "center", gap: 4 },
  row: { marginHorizontal: -SCREEN_EDGE },
  unseen: { opacity: 0 },
  whole: { alignSelf: "stretch", gap: 20 },
});

/**
 * An account's faces as a row swiped from side to side, the one in the middle whole and named
 * beneath, and its neighbours either side of it smaller and fainter, with a tick as each comes to
 * the middle. On a screen wider than a phone it keeps to the narrow page it sits in, as wide as it
 * is on a phone with the page's margins either side, rather than the whole width of the screen.
 *
 * @param profiles - The profiles on the account.
 * @param startAt - Which face starts in the middle, read once as the row appears.
 * @param drawFace - Draws a face, told how large it is in the middle, whether it is there, and how
 *   to bring it there.
 * @param onCentred - Told whose face comes to the middle each time another does.
 */
const AFaceRow = ({ profiles, startAt, drawFace, onCentred }: AFaceRowProps) => {
  const { width: screenWide } = useWindowDimensions();
  const narrowSide = useNarrowSide();
  const larger = useHowLargeToDraw();
  const width = screenWide - 2 * (narrowSide - SCREEN_EDGE_DRAWN);
  const side = FACE_SIDE * larger;
  const slot = Math.round(width * SLOT_SHARE);
  const last = profiles.length - 1;
  const [first] = useState(() => Math.min(Math.max(startAt, 0), Math.max(last, 0)));
  const [centred, setCentred] = useState(first);
  const scrolled = useSharedValue(first);
  const lastTicked = useSharedValue(first);
  const row = useAnimatedRef<Animated.ScrollView>();
  const aimedAt = useSharedValue(-1);
  const showing = profiles[Math.min(centred, last)];

  /**
   * Notes which face has come to the middle, and tells whoever wants to know.
   *
   * @param at - Where the face is along the row.
   */
  const comesToTheMiddle = (at: number) => {
    setCentred(at);

    const came = profiles[at];

    if (came !== undefined) {
      onCentred?.(came);
    }
  };

  const followRow = useAnimatedScrollHandler({
    onScroll: (event) => {
      const at = event.contentOffset.x / slot;
      const nearest = Math.min(Math.max(Math.round(at), 0), last);

      scrolled.set(at);

      if (nearest !== lastTicked.get()) {
        lastTicked.set(nearest);
        scheduleOnRN(comesToTheMiddle, nearest);
        scheduleOnRN(Haptics.selectionAsync);
      }
    },
  });

  useAnimatedReaction(
    () => aimedAt.get(),
    (at) => {
      if (at >= 0) {
        scrollTo(row, at * slot, 0, true);
        aimedAt.set(-1);
      }
    },
  );

  return (
    <View style={styles.whole}>
      <View style={styles.row}>
        <Animated.ScrollView
          ref={row}
          horizontal
          style={{ flexGrow: 0, height: side }}
          showsHorizontalScrollIndicator={false}
          snapToInterval={slot}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={followRow}
          contentOffset={{ x: first * slot, y: 0 }}
          contentContainerStyle={{ paddingHorizontal: (width - slot) / 2 }}
        >
          {profiles.map((profile, at) => (
            <ARowSlot key={profile.id} at={at} scrolled={scrolled} wide={slot} side={side}>
              {drawFace(profile, {
                side,
                isCentred: at === centred,
                bringIn: () => {
                  aimedAt.set(at);
                },
              })}
            </ARowSlot>
          ))}
        </Animated.ScrollView>
      </View>

      {showing === undefined ? null : (
        <View style={styles.named}>
          <Words size="display" isCentred lines={1}>
            {showing.name}
          </Words>
          <View
            style={showing.needsAPin === true ? undefined : styles.unseen}
            accessibilityElementsHidden={showing.needsAPin !== true}
            importantForAccessibility={showing.needsAPin === true ? "auto" : "no-hide-descendants"}
          >
            <Words size="small" tone="muted" isCentred>
              {t("screens.profileFace.pinSetupRequired")}
            </Words>
          </View>
        </View>
      )}
    </View>
  );
};

AFaceRow.displayName = "AFaceRow";

export { AFaceRow };
