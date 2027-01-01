import { ScrollView, StyleSheet, Text, View } from "react-native";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { SidePanelProps } from "@ValenceTv/components/SidePanel/SidePanel.types";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const WIDTH = 720;

/**
 * A panel down the right of the picture, over the film, that keeps the remote inside it until Menu
 * closes it: what it is at its head, and what it holds scrolling beneath. Over a page rather than a
 * film, it sits on a solid sheet with the page dimmed behind it, as a list to choose from does, so
 * the page does not show through what it says.
 *
 * @param title - What it is.
 * @param children - What it holds.
 * @param isOverAPage - Whether it is over a page rather than over the picture.
 */
const SidePanel = ({ title, children, isOverAPage = false }: SidePanelProps) => (
  <>
    {isOverAPage ? <View pointerEvents="none" style={styles.dim} /> : null}
    <FocusGuide
      style={[styles.panel, isOverAPage && styles.sheet]}
      trapsLeft
      trapsRight
      trapsUp
      trapsDown
    >
      <FadeIn>
        <Text style={styles.title}>{title}</Text>

        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      </FadeIn>
    </FocusGuide>
  </>
);

SidePanel.displayName = "SidePanel";

const styles = StyleSheet.create({
  panel: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: WIDTH,
    paddingTop: tokens.space.xl,
    paddingHorizontal: tokens.space.lg,
    backgroundColor: "rgba(12,12,12,0.92)",
  },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: {
    top: tokens.space.lg,
    right: tokens.space.lg,
    bottom: tokens.space.lg,
    paddingTop: tokens.space.lg,
    paddingHorizontal: tokens.space.md,
    borderRadius: tokens.radii.xl,
    borderWidth: 1,
    borderColor: tokens.colours.line,
    backgroundColor: tokens.colours.raised,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    ...lineOnAndroid(tokens.type.heading),
    fontWeight: "700",
    marginBottom: tokens.space.md,
    paddingHorizontal: tokens.space.md,
  },
  list: { gap: tokens.space.xs, paddingBottom: tokens.space.xl },
});

export { SidePanel };
