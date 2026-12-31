import { Children, Fragment, isValidElement, useContext } from "react";
import { StyleSheet, Text, View } from "react-native";
import Reanimated, { Easing, FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { FONTS } from "@ValenceNative/theme/FONTS";
import { GROUND } from "@ValenceMobile/theme/GROUND";
import { fillOn } from "@ValenceMobile/theme/fillOn";
import { theColours } from "@ValenceMobile/theme/theColours";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { GROUPS_SEE_THROUGH } from "@ValenceMobile/components/AGroup/GROUPS_SEE_THROUGH";
import type { AGroupProps } from "@ValenceMobile/components/AGroup/AGroup.types";

const SETTLES = LinearTransition.duration(200).easing(Easing.out(Easing.cubic));

const COMES = FadeIn.duration(160);

const GOES = FadeOut.duration(120);

const styles = StyleSheet.create({
  card: { borderRadius: 16, overflow: "hidden" },
  seeThrough: { borderRadius: 24, borderWidth: StyleSheet.hairlineWidth },
  group: { gap: 8 },
  line: { height: StyleSheet.hairlineWidth },
  title: {
    fontFamily: FONTS.sans.medium,
    fontSize: 12,
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    textTransform: "uppercase",
  },
});

/**
 * Settings that belong together, drawn as the phone's own settings draw them: the group's name in
 * small capitals above, and its rows on one solid rounded card with a hairline between each. On a
 * card that says what colour it is, the group's card takes the same fill a badge there does, so it
 * answers the colour beneath it.
 *
 * @param title - What the group is, said above it.
 * @param isSeeThrough - Whether its card lets what is behind it show through, as it does over a
 *   profile's own colour, with a hairline round its edge; by default, whether the page it is on
 *   says its groups do.
 * @param lineFrom - How far in from its left edge the lines between rows start, so they can begin
 *   where the rows' words do.
 * @param isSmooth - Whether rows that come and go fade in and out, with the card growing and
 *   shrinking round them, rather than its size jumping, for a group whose rows a switch in it shows.
 */
const AGroup = ({
  children,
  title,
  isSeeThrough: asked,
  lineFrom = 16,
  isSmooth = false,
}: AGroupProps) => {
  const pageSeesThrough = useContext(GROUPS_SEE_THROUGH);
  const isSeeThrough = asked ?? pageSeesThrough;
  const colours = useTheColours();
  const isDark = colours.surface === theColours.dark.surface;
  const rows = Children.toArray(children);
  const ground = useContext(GROUND);

  return (
    <View style={styles.group}>
      {title === undefined ? null : (
        <Text style={[styles.title, { color: colours.textMuted }]}>{title}</Text>
      )}

      <Reanimated.View
        {...(isSmooth ? { layout: SETTLES } : {})}
        style={[
          styles.card,
          isSeeThrough
            ? [
                styles.seeThrough,
                {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.07)"
                    : "rgba(255, 255, 255, 0.72)",
                  borderColor: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(255, 255, 255, 0.9)",
                },
              ]
            : {
                backgroundColor:
                  ground === null ? (isDark ? "#1c1c1e" : "#ffffff") : fillOn(ground),
              },
        ]}
      >
        {rows.map((row, at) => {
          const line =
            at === 0 ? null : (
              <View
                style={[
                  styles.line,
                  { marginLeft: lineFrom },
                  { backgroundColor: isDark ? "rgba(255, 255, 255, 0.1)" : colours.border },
                ]}
              />
            );
          const key = isValidElement(row) && row.key !== null ? row.key : at;

          return isSmooth ? (
            <Reanimated.View key={key} entering={COMES} exiting={GOES} layout={SETTLES}>
              {line}
              {row}
            </Reanimated.View>
          ) : (
            <Fragment key={key}>
              {line}
              {row}
            </Fragment>
          );
        })}
      </Reanimated.View>
    </View>
  );
};

AGroup.displayName = "AGroup";

export { AGroup };
