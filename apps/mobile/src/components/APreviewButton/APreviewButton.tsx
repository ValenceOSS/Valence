import { Pause, Play } from "@keyline-icons/react-native/fill";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { usePreview } from "@ValenceClient/music/usePreview";
import { usePrefersStillness } from "@ValenceNative/motion/usePrefersStillness";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Icon } from "@ValenceMobile/components/Icon/Icon";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { APreviewButtonProps } from "@ValenceMobile/components/APreviewButton/APreviewButton.types";
import { t } from "@ValenceI18n/t";

const NUMBER_EDGE = 30;

const PLAY_BALANCED = 0.07;

const FOLLOWS_FOR_MS = 260;

const TURNS_FOR_MS = 140;

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

const AT_A_STEADY_PACE = Easing.bezier(0, 0, 1, 1);

const styles = StyleSheet.create({
  cover: {
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  mark: { position: "absolute" },
  number: {
    alignItems: "center",
    borderRadius: NUMBER_EDGE / 2,
    borderWidth: 1,
    height: NUMBER_EDGE,
    justifyContent: "center",
    overflow: "hidden",
    width: NUMBER_EDGE,
  },
  played: {
    bottom: 0,
    height: 3,
    left: 0,
    position: "absolute",
    right: 0,
    transformOrigin: "left",
  },
});

/**
 * A song's preview, played in place of the music from a mark laid over its cover, or in place of
 * its number where the list shows no covers. Playing, the mark turns from play to pause and a bar
 * along its foot glides along as the preview plays; with Reduce Motion on, the mark only fades and
 * the bar keeps step without gliding. The play mark sits a little right of the middle, where its
 * weight looks centred. Where the song has no preview, what was given to stand there
 * otherwise is drawn, or nothing.
 *
 * @param src - Where the preview plays from, or nothing.
 * @param title - The song, for anybody who cannot see the mark.
 * @param over - Whether it lies over the song's cover or stands in for its number.
 * @param otherwise - What stands in its place where the song has no preview.
 */
const APreviewButton = ({ src, title, over, otherwise = null }: APreviewButtonProps) => {
  const colours = useTheColours();
  const preview = usePreview(src);
  const isStill = usePrefersStillness();
  const [turned] = useState(() => new Animated.Value(0));
  const [played] = useState(() => new Animated.Value(0));
  const isPlaying = preview.isAvailable && preview.isPlaying;
  const progress = isPlaying ? preview.progress : 0;

  useEffect(() => {
    Animated.timing(turned, {
      toValue: isPlaying ? 1 : 0,
      duration: TURNS_FOR_MS,
      easing: EASE_OUT,
      useNativeDriver: true,
    }).start();
  }, [isPlaying, turned]);

  useEffect(() => {
    if (isStill || progress === 0) {
      played.setValue(progress);

      return;
    }

    Animated.timing(played, {
      toValue: progress,
      duration: FOLLOWS_FOR_MS,
      easing: AT_A_STEADY_PACE,
      useNativeDriver: true,
    }).start();
  }, [progress, isStill, played]);

  if (!preview.isAvailable) {
    return otherwise;
  }

  const isOnCover = over === "cover";
  const ink = isOnCover ? "#ffffff" : colours.text;
  const size = isOnCover ? 16 : 12;
  const markOf = (isShownWhilePlaying: boolean) => {
    const range = isShownWhilePlaying ? [0, 1] : [1, 0];

    return {
      opacity: turned.interpolate({ inputRange: [0, 1], outputRange: range }),
      transform: isStill
        ? []
        : [
            {
              scale: turned.interpolate({
                inputRange: [0, 1],
                outputRange: range.map((at) => 0.8 + at * 0.2),
              }),
            },
          ],
    };
  };

  return (
    <Button
      tone="bare"
      fills={isOnCover}
      label={
        preview.isPlaying
          ? t("screens.previewButton.stopThePreviewOf", { title })
          : t("screens.previewButton.playAPreviewOf", { title })
      }
      isChosen={preview.isPlaying}
      onPress={preview.toggle}
    >
      <View
        style={
          isOnCover
            ? styles.cover
            : [
                styles.number,
                { backgroundColor: colours.surfaceRaised, borderColor: colours.border },
              ]
        }
      >
        {preview.isPlaying ? (
          <Animated.View
            testID="preview-progress"
            style={[styles.played, { backgroundColor: ink, transform: [{ scaleX: played }] }]}
          />
        ) : null}
        <Animated.View style={[styles.mark, markOf(false)]}>
          <View style={{ transform: [{ translateX: size * PLAY_BALANCED }] }}>
            <Icon of={Play} size={size} colour={ink} />
          </View>
        </Animated.View>
        <Animated.View style={[styles.mark, markOf(true)]}>
          <Icon of={Pause} size={size} colour={ink} />
        </Animated.View>
      </View>
    </Button>
  );
};

APreviewButton.displayName = "APreviewButton";

export { APreviewButton };
