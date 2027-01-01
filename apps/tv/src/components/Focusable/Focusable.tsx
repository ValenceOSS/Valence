import { useContext, useEffect, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet } from "react-native";
import { FadesFocus } from "@ValenceTv/components/Focusable/FadesFocus";
import { useKeepsStill } from "@ValenceTv/platform/useKeepsStill";
import { CardRing } from "@ValenceTv/components/CardRing/CardRing";
import { LiftOnFocus } from "@ValenceTv/components/LiftOnFocus/LiftOnFocus";
import { tokens } from "@ValenceTv/theme/tokens";
import { useFocusHints } from "@ValenceTv/components/Focusable/hooks/useFocusHints/useFocusHints";
import type { FocusableProps } from "@ValenceTv/components/Focusable/Focusable.types";

const FADES_OVER_MS = 180;

/**
 * Something the remote can land on and press. Every control on the television is one of these, the
 * way every control on the web is a Button: it owns the pressable element, and nothing else draws
 * one.
 *
 * Landing on it lifts it, the way the rest of tvOS does, with a shadow beneath where it asks for
 * one. The lift is driven natively, in the same animation as the television's own move, so it never
 * trails the remote. It also tells whatever is inside whether it is the one landed on, so a poster
 * can light its title and a row can show its outline. The system's focus engine decides where the
 * remote goes next; this only says what focus looks like here. Landing on it draws nothing again
 * unless what is inside is drawn differently for being landed on. Where the screens around it ask,
 * as the way in does, that look fades in and out rather than snapping: what is inside is drawn both
 * ways, one over the other, and the focused one faded on the native driver, since a colour cannot
 * be.
 *
 * It asks to start with the remote only until it has had it once, since tvOS hands focus back to a
 * view that wants it every time that view is laid out again, pulling the remote off wherever it
 * went.
 *
 * @param children - What is drawn, or a function told whether this is focused.
 * @param onPress - Told when it is pressed.
 * @param onHold - Told when select is held down on it, for a second thing to do with it.
 * @param onFocus - Told when the remote lands on it.
 * @param onBlur - Told when the remote leaves it.
 * @param shadow - The picture that casts a shadow while lifted, as a card's does: how tall it is
 *   from the top, how rounded, and how far its shadow spreads where shorter than the television's
 *   own.
 * @param isRinged - Whether a card that casts a shadow is ringed on Android TV while focused; not for
 *   one that draws the ring itself, or already turns white.
 * @param label - What it is called, for VoiceOver.
 * @param hasPreferredFocus - Whether the remote should start here when the screen appears.
 * @param isDisabled - Whether it can be landed on at all.
 * @param isChosen - Whether it is ticked, where it is one of several that can be, said to VoiceOver.
 * @param scale - How far it lifts when focused.
 * @param isAnchoredLeft - Whether it lifts from its left edge, as a row in a list does.
 * @param nextFocusRight - Where pressing right goes, where it should not be left to the television
 *   to find: another element, or this one to stay put.
 * @param nextFocusDown - Where pressing down goes, where it should not be left to the television.
 * @param nextFocusUp - Where pressing up goes, where it should not be left to the television.
 * @param style - How it is laid out.
 * @param ref - Handed the pressable element, for something that has to send the remote to it.
 */
const Focusable = ({
  children,
  ref,
  onPress,
  onHold,
  onFocus,
  onBlur,
  shadow = null,
  isRinged = true,
  label,
  hasPreferredFocus = false,
  isDisabled = false,
  isChosen,
  scale = tokens.FOCUS_SCALE,
  isAnchoredLeft = false,
  nextFocusRight,
  nextFocusDown,
  nextFocusUp,
  style,
}: FocusableProps) => {
  const [isFocused, setIsFocused] = useState(false);
  const [hasHadFocus, setHasHadFocus] = useState(false);
  const hasRing = isRinged && shadow !== null && Platform.OS === "android";
  const isDrawnByFocus = typeof children === "function" || hasRing;
  const fades = useContext(FadesFocus);
  const isStill = useKeepsStill();
  const [lit] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!fades) {
      return undefined;
    }

    if (isStill) {
      lit.setValue(isFocused ? 1 : 0);

      return undefined;
    }

    const fading = Animated.timing(lit, {
      toValue: isFocused ? 1 : 0,
      duration: FADES_OVER_MS,
      useNativeDriver: true,
    });

    fading.start();

    return () => {
      fading.stop();
    };
  }, [fades, isFocused, isStill, lit]);
  const { ref: pressableRef, hints } = useFocusHints(ref, hasPreferredFocus && !hasHadFocus, {
    ...(nextFocusRight === undefined ? {} : { right: nextFocusRight }),
    ...(nextFocusDown === undefined ? {} : { down: nextFocusDown }),
    ...(nextFocusUp === undefined ? {} : { up: nextFocusUp }),
  });

  return (
    <LiftOnFocus
      scale={scale}
      shadowHeight={shadow?.height ?? 0}
      cornerRadius={shadow?.cornerRadius ?? 0}
      {...(shadow?.reach === undefined ? {} : { shadowReach: shadow.reach })}
      isAnchoredLeft={isAnchoredLeft}
      style={style}
    >
      <Pressable
        ref={pressableRef}
        accessibilityRole="button"
        accessibilityLabel={label}
        {...(isChosen === undefined ? {} : { accessibilityState: { selected: isChosen } })}
        disabled={isDisabled}
        focusable={!isDisabled}
        onPress={onPress}
        {...hints}
        {...(onHold === undefined ? {} : { onLongPress: onHold })}
        onFocus={() => {
          if (isDrawnByFocus) {
            setIsFocused(true);
          }

          if (hasPreferredFocus) {
            setHasHadFocus(true);
          }

          onFocus?.();
        }}
        onBlur={() => {
          if (isDrawnByFocus) {
            setIsFocused(false);
          }

          onBlur?.();
        }}
      >
        {typeof children !== "function" ? (
          children
        ) : fades ? (
          <>
            {children(false)}
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[StyleSheet.absoluteFill, { opacity: lit }]}
            >
              {children(true)}
            </Animated.View>
          </>
        ) : (
          children(isFocused)
        )}

        {hasRing ? (
          <CardRing isShown={isFocused} height={shadow.height} cornerRadius={shadow.cornerRadius} />
        ) : null}
      </Pressable>
    </LiftOnFocus>
  );
};

Focusable.displayName = "Focusable";

export { Focusable };
