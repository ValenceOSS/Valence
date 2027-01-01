import { useEffect, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { EASINGS } from "@ValenceMobile/theme/EASINGS";
import type { ABlurOverProps } from "@ValenceMobile/components/ABlur/components/ABlurOver/ABlurOver.types";

const HOW_MUCH = 80;

/**
 * An even blur of one particular view, as Android draws one, which has to be told what it is
 * blurring. It fades in and out, and blurs nothing while it cannot be seen, so a page at its top
 * costs no more to draw.
 *
 * @param over - The view it blurs, which must not hold the blur itself.
 * @param isDark - Whether the page is dark.
 * @param isOn - Whether it is blurring, which it moves to over time.
 * @param changesOver - How long it takes to come or go, in milliseconds.
 */
const ABlurOver = ({ over, isDark, isOn, changesOver }: ABlurOverProps) => {
  const [shown] = useState(() => new Animated.Value(isOn ? 1 : 0));
  const [isGone, setIsGone] = useState(!isOn);

  if (isOn && isGone) {
    setIsGone(false);
  }

  useEffect(() => {
    const changing = Animated.timing(shown, {
      toValue: isOn ? 1 : 0,
      duration: changesOver,
      easing: EASINGS.out,
      useNativeDriver: true,
    });

    changing.start(({ finished }) => {
      if (finished && !isOn) {
        setIsGone(true);
      }
    });

    return () => {
      changing.stop();
    };
  }, [isOn, changesOver, shown]);

  return (
    <Animated.View
      collapsable={false}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity: shown }]}
    >
      <BlurView
        blurTarget={over}
        blurMethod="dimezisBlurViewSdk31Plus"
        tint={isDark ? "dark" : "light"}
        intensity={isGone ? 0 : HOW_MUCH}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
};

ABlurOver.displayName = "ABlurOver";

export { ABlurOver };
