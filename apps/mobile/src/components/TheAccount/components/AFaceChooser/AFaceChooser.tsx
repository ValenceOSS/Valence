import { useEffect, useRef, useState } from "react";
import type { ComponentRef } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Shuffle } from "@keyline-icons/react-native";
import { AVATAR_STYLES } from "@ValenceContracts/schemas/ViewerProfile";
import type { Avatar, ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { AVATAR_STYLE_NAMES } from "@ValenceClient/profiles/AVATAR_STYLE_NAMES";
import { saveProfile } from "@ValenceClient/profiles/fetchProfiles";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { AFace } from "@ValenceMobile/components/AFace/AFace";
import { AFloatingCard } from "@ValenceMobile/components/AFloatingCard/AFloatingCard";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { AFaceSlot } from "@ValenceMobile/components/TheAccount/components/AFaceChooser/components/AFaceSlot/AFaceSlot";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { t } from "@ValenceI18n/t";
import type { ARectOnScreen } from "@ValenceMobile/carrying/makeTheCarried.types";
import type { AFaceChooserProps } from "@ValenceMobile/components/TheAccount/components/AFaceChooser/AFaceChooser.types";

const SIDE = 104;

const SLOT = 118;

const CARD_MARGIN = 10;

const FLIES_OVER = 520;

const FLIGHT = Easing.bezier(0.32, 0.72, 0, 1);

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10, justifyContent: "center" },
  ghost: { overflow: "hidden", position: "absolute" },
  named: { alignItems: "center", gap: 4 },
  row: { marginHorizontal: -20 },
});

/**
 * A new random seed for drawing faces.
 *
 * @returns The seed.
 */
const aNewSeed = (): string => Math.random().toString(36).slice(2, 12);

/**
 * The quick way to change a profile's face, opened from its picture: the profile blurs away behind
 * a card that rises in its lower half, and the picture flies down from the top into the middle of
 * a row of drawn faces, one for each style, swiped through with a tick as each settles in the
 * middle, its style named beneath it. Shuffle draws new faces in every style; saving flies the one
 * in the middle back up into the picture's place as the card dissolves and the profile comes back
 * into focus. A photo or initials are a press away, in the full editor.
 *
 * @param profile - The profile whose face is being chosen.
 * @param from - Where the profile's picture is on the screen, which faces fly from and back to.
 * @param onLand - Told a saved face has arrived in the picture's place.
 * @param onClose - Told it has gone.
 * @param onMore - Told somebody wants a photo or initials instead.
 */
const AFaceChooser = ({ profile, from, onLand, onClose, onMore }: AFaceChooserProps) => {
  const isStill = usePrefersStillness();
  const { width } = useWindowDimensions();
  const cache = useQueryClient();
  const start = profile.avatar;
  const [seed, setSeed] = useState(start.kind === "drawn" ? start.seed : profile.id);
  const [chosen, setChosen] = useState(
    start.kind === "drawn" ? Math.max(AVATAR_STYLES.indexOf(start.style), 0) : 0,
  );
  const [target, setTarget] = useState<ARectOnScreen | null>(null);
  const [ghostFace, setGhostFace] = useState<Avatar>(start);
  const [isFlying, setIsFlying] = useState(from !== null && !isStill);
  const [isOpen, setIsOpen] = useState(true);
  const afterLeaving = useRef(onClose);
  const middle = useRef<ComponentRef<typeof View>>(null);
  const flight = useSharedValue(0);
  const scrolled = useSharedValue(chosen);
  const lastTicked = useSharedValue(chosen);
  const rowWide = width - CARD_MARGIN * 2;
  const style = AVATAR_STYLES[chosen] ?? AVATAR_STYLES[0];
  const isOnColour = start.kind === "drawn" && start.isOnColour === true;
  const isShowingFlight = isFlying && !isStill;
  const drawnAs = (one: (typeof AVATAR_STYLES)[number]): Avatar => ({
    kind: "drawn",
    style: one,
    seed,
    ...(isOnColour ? { isOnColour: true } : {}),
  });

  useEffect(() => {
    if (target === null || from === null || isStill || !isOpen) {
      return;
    }

    flight.set(0);
    flight.set(
      withTiming(1, { duration: FLIES_OVER, easing: FLIGHT }, (isDone) => {
        "worklet";

        if (isDone === true) {
          scheduleOnRN(setIsFlying, false);
        }
      }),
    );
  }, [target, from, flight, isStill, isOpen]);

  const followRow = useAnimatedScrollHandler({
    onScroll: (event) => {
      const at = event.contentOffset.x / SLOT;
      const nearest = Math.min(Math.max(Math.round(at), 0), AVATAR_STYLES.length - 1);

      scrolled.set(at);

      if (nearest !== lastTicked.get()) {
        lastTicked.set(nearest);
        scheduleOnRN(setChosen, nearest);
        scheduleOnRN(Haptics.selectionAsync);
      }
    },
  });

  /**
   * Puts the card away, the profile coming back into focus behind it.
   *
   * @param then - Told once it has gone.
   */
  const leave = (then: () => void) => {
    afterLeaving.current = then;
    setIsOpen(false);
  };

  const save = () => {
    const avatar = drawnAs(style);
    const watchingKey = profileQueries.watching().queryKey;

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    cache.setQueryData<ViewerProfile | null>(watchingKey, (was) =>
      was === undefined || was === null ? was : { ...was, avatar },
    );
    void saveProfile(profile.id, profile.name, profile.colour, avatar).then(async () => {
      await cache.invalidateQueries({ queryKey: profileQueries.key });
      await cache.invalidateQueries({ queryKey: sessionQueries.key });
    });

    if (from === null || target === null || isStill) {
      leave(() => {
        onLand();
        onClose();
      });

      return;
    }

    setGhostFace(avatar);
    setIsFlying(true);
    flight.set(1);
    flight.set(withTiming(0, { duration: FLIES_OVER, easing: FLIGHT }));
    setTimeout(onLand, FLIES_OVER);
    leave(onClose);
  };

  const ghost = useAnimatedStyle(() => {
    if (from === null) {
      return { opacity: 0 };
    }

    if (target === null) {
      return {
        borderRadius: from.width / 2,
        height: from.height,
        left: from.x,
        opacity: 1,
        top: from.y,
        width: from.width,
      };
    }

    const at = flight.get();

    return {
      borderRadius: interpolate(at, [0, 1], [from.width / 2, target.width / 2]),
      height: interpolate(at, [0, 1], [from.height, target.height]),
      left: interpolate(at, [0, 1], [from.x, target.x]),
      opacity: 1,
      top: interpolate(at, [0, 1], [from.y, target.y]),
      width: interpolate(at, [0, 1], [from.width, target.width]),
    };
  });

  return (
    <AFloatingCard
      isOpen={isOpen}
      title={t("phone.faceChooser.pickYourFace")}
      onClose={() => {
        leave(onClose);
      }}
      onGone={() => {
        afterLeaving.current();
      }}
      footer={
        <>
          <Button tone="bright" isWide onPress={save}>
            {t("common.save")}
          </Button>

          <View style={styles.actions}>
            <Button
              tone="quiet"
              icon={Shuffle}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSeed(aNewSeed());
              }}
            >
              {t("common.shuffle")}
            </Button>
            <Button
              tone="quiet"
              icon={ImagePlus}
              onPress={() => {
                leave(() => {
                  onClose();
                  onMore();
                });
              }}
            >
              {t("phone.faceChooser.photoOrInitials")}
            </Button>
          </View>
        </>
      }
      over={
        isShowingFlight ? (
          <Animated.View pointerEvents="none" style={[styles.ghost, ghost]}>
            <AFace profile={{ ...profile, avatar: ghostFace }} side={SIDE} isBare />
          </Animated.View>
        ) : null
      }
    >
      <View style={styles.row}>
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={SLOT}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={followRow}
          contentOffset={{ x: chosen * SLOT, y: 0 }}
          contentContainerStyle={{ paddingHorizontal: (rowWide - SLOT) / 2 }}
        >
          {AVATAR_STYLES.map((one, at) => (
            <AFaceSlot
              key={one}
              at={at}
              scrolled={scrolled}
              wide={SLOT}
              side={SIDE}
              profile={{ ...profile, avatar: drawnAs(one) }}
              isHidden={isShowingFlight && at === chosen}
            />
          ))}
        </Animated.ScrollView>

        <View
          ref={middle}
          pointerEvents="none"
          collapsable={false}
          style={{
            height: SIDE,
            left: (rowWide - SIDE) / 2,
            position: "absolute",
            top: 0,
            width: SIDE,
          }}
          onLayout={() => {
            middle.current?.measureInWindow((x, y, wide, high) => {
              setTarget({ x, y, width: wide, height: high });
            });
          }}
        />
      </View>

      <View style={styles.named}>
        <Words size="display" isCentred lines={1}>
          {AVATAR_STYLE_NAMES[style]}
        </Words>
        <Words size="small" tone="muted" isCentred>
          {t("phone.faceChooser.swipeForAnother")}
        </Words>
      </View>
    </AFloatingCard>
  );
};

AFaceChooser.displayName = "AFaceChooser";

export { AFaceChooser };
