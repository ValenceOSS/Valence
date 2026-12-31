import { useContext, useState } from "react";
import { Animated, StyleSheet, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { APreview } from "@ValenceMobile/components/APreview/APreview";
import { ARemotePicture } from "@ValenceMobile/components/ARemotePicture/ARemotePicture";
import { ASoundSwitch } from "@ValenceMobile/components/ASoundSwitch/ASoundSwitch";
import { ATitleLogo } from "@ValenceMobile/components/ATitleLogo/ATitleLogo";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { SCROLLED_BY } from "@ValenceMobile/components/Screen/SCROLLED_BY";
import { useSoundPreference } from "@ValenceMobile/hooks/useSoundPreference";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { withAlpha } from "@ValenceCore/functions/withAlpha";
import { useLogoGrows } from "@ValenceMobile/components/ATitleLogo/useLogoGrows";
import type { ATitleHeadProps } from "@ValenceMobile/components/ATitleHead/ATitleHead.types";

const TALL = 1.05;

const AT_MOST_OF_THE_HEIGHT = 0.6;

const LOGO_HIGH = 88;

const LOGO_AT_MOST = 0.7;

const INTO_THE_PAGE_FROM = 0.88;

const INTO_THE_FADE = 24;

const FADES_FROM = 0.6;

const SOFTENED_FULLY_AT = 80;

const SOFTENED_OVER = 160;

const UNDER_THE_CLOCK = "linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0) 100%)";

const BEHIND_THE_LETTERING =
  "linear-gradient(to bottom, rgba(0, 0, 0, 0) 30%, rgba(0, 0, 0, 0.35) 60%, rgba(0, 0, 0, 0.6) 92%)";

const styles = StyleSheet.create({
  clock: { height: 120, left: 0, position: "absolute", right: 0, top: 0 },
  softened: { height: SOFTENED_OVER, left: 0, position: "absolute", right: 0, top: 0 },
  fills: { bottom: 0, left: 0, position: "absolute", right: 0, top: 0 },
  logo: { alignItems: "center", left: SCREEN_EDGE, position: "absolute", right: SCREEN_EDGE },
  sound: { position: "absolute", right: 6 },
  whole: { marginBottom: 8, overflow: "hidden" },
});

/**
 * The head of a title's page, as the web's dialog draws it: the title's backdrop running edge to
 * edge under the clock, its clip fading in over that a moment later, and the title's lettering
 * centred low across where the picture gives way to the page below it, over a darkening of the
 * picture.
 *
 * The picture is darkened behind the lettering whatever the page is, as the web darkens it, since
 * lettering is almost always white and a light page would otherwise swallow it; only the strip
 * below the lettering fades to the page's own colour. The top is darkened too, and the clock drawn
 * light, so both read over a bright picture. Pulled down past the top of its page, the top of
 * the picture softens into the colour above it, so it never ends in a hard edge.
 *
 * It stands a little taller than the screen is wide, but never more than six tenths of the screen's
 * height, so the open inside of a folding phone still shows the title beneath the picture.
 *
 * Something the library does not hold, such as a film somebody may ask for, is drawn the same way
 * from where its backdrop and lettering are, with its trailer fading in over the backdrop in place
 * of the library's clip where the server streams one, heard or not as the library's clips are.
 *
 * @param props - The title's name, the colour its artwork fades into where that is not the page's
 *   own, and either which title it is — whose backdrop and clip to draw, whether it has a
 *   backdrop, and whose lettering to draw, which for a programme is one of its episodes — or where
 *   its backdrop, lettering and trailer are, or what is drawn in place of a backdrop, such as the
 *   covers of the albums a mix is made of, and who to tell whether the trailer is being found,
 *   has been found, or is not coming.
 */
const ATitleHead = (props: ATitleHeadProps) => {
  const { title, ground } = props;
  const colours = useTheColours();
  const logoGrows = useLogoGrows();
  const into = ground ?? colours.surface;
  const { width, height } = useWindowDimensions();
  const { isMuted, toggle } = useSoundPreference();
  const [isPlaying, setIsPlaying] = useState(false);
  const scrolled = useContext(SCROLLED_BY);
  const high = Math.min(width * TALL, height * AT_MOST_OF_THE_HEIGHT);
  const fadeStart = FADES_FROM * 100;
  const fadeSpan = 100 - fadeStart;
  const intoThePage = `linear-gradient(to bottom, ${[0, 0.08, 0.25, 0.5, 0.78, 1]
    .map(
      (alpha, at) => `${withAlpha(into, alpha)} ${(fadeStart + (fadeSpan * at) / 5).toFixed(1)}%`,
    )
    .join(", ")})`;

  return (
    <View style={[styles.whole, { height: high }]}>
      <StatusBar style="light" />

      {"mediaId" in props ? (
        <APreview
          mediaId={props.mediaId}
          hasBackdrop={props.hasBackdrop}
          isShowing
          isMuted={isMuted}
          onPlaying={setIsPlaying}
        />
      ) : (
        <>
          {props.drawn !== undefined ? (
            <View style={styles.fills}>{props.drawn}</View>
          ) : props.backdrop === null ? null : (
            <ARemotePicture style={styles.fills} uri={props.backdrop} />
          )}

          {props.clip === null || props.clip === undefined ? null : (
            <APreview
              clip={props.clip}
              isShowing
              isMuted={isMuted}
              onPlaying={setIsPlaying}
              {...(props.onFinding === undefined ? {} : { onFinding: props.onFinding })}
            />
          )}
        </>
      )}

      <View
        pointerEvents="none"
        style={[styles.clock, { experimental_backgroundImage: UNDER_THE_CLOCK }]}
      />

      <View
        pointerEvents="none"
        style={[styles.fills, { experimental_backgroundImage: BEHIND_THE_LETTERING }]}
      />

      <View
        pointerEvents="none"
        style={[styles.fills, { experimental_backgroundImage: intoThePage }]}
      />

      {scrolled === null ? null : (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.softened,
            {
              experimental_backgroundImage: `linear-gradient(to bottom, ${into} 0%, ${withAlpha(into, 0)} 100%)`,
              opacity: scrolled.interpolate({
                inputRange: [-SOFTENED_FULLY_AT, 0],
                outputRange: [1, 0],
                extrapolate: "clamp",
              }),
            },
          ]}
        />
      )}

      {isPlaying ? (
        <View style={[styles.sound, { bottom: high * (1 - INTO_THE_PAGE_FROM) - INTO_THE_FADE }]}>
          <ASoundSwitch isMuted={isMuted} onToggle={toggle} />
        </View>
      ) : null}

      <View
        style={[
          styles.logo,
          { bottom: Math.max(high * (1 - INTO_THE_PAGE_FROM) - (LOGO_HIGH * logoGrows) / 2, 0) },
        ]}
      >
        <ATitleLogo
          {...("mediaId" in props
            ? { mediaId: props.letteredBy }
            : { mediaId: null, uri: props.lettering })}
          title={title}
          high={LOGO_HIGH * logoGrows}
          widest={width * LOGO_AT_MOST}
          isOnArtwork
        />
      </View>
    </View>
  );
};

ATitleHead.displayName = "ATitleHead";

export { ATitleHead };
