import { StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { AGlow } from "@ValenceMobile/components/AGlow/AGlow";
import { SCREEN_EDGE } from "@ValenceMobile/components/Screen/SCREEN_EDGE";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import type { ACardGlowProps } from "@ValenceMobile/components/ACardGlow/ACardGlow.types";

const GLOW_HIGH = 520;

const GLOW_ABOVE = 140;

const styles = StyleSheet.create({
  glow: { height: GLOW_HIGH, left: -SCREEN_EDGE, position: "absolute", right: -SCREEN_EDGE },
});

/**
 * The light behind the top of a card page, in the colour of whoever is watching, reaching from above
 * the top of the card across its whole width: drawn by the card's head, or by each of a card's pages
 * in turn, so it slides away with the page it is on.
 *
 * @param lit - Changed to bring it up from dim again.
 * @param headAt - How far below what draws it the card's head starts, which may be above it.
 * @param startsLit - Whether it is already up when it is first drawn, as on a page opened after the
 *   card.
 */
const ACardGlow = ({ lit, headAt = 0, startsLit = false }: ACardGlowProps) => {
  const colours = useTheColours();
  const watching = useQuery(profileQueries.watching());

  return (
    <View pointerEvents="none" style={[styles.glow, { top: headAt - GLOW_ABOVE }]}>
      <AGlow
        colour={watching.data?.colour ?? colours.accent}
        high={GLOW_HIGH}
        lit={lit}
        startsLit={startsLit}
      />
    </View>
  );
};

ACardGlow.displayName = "ACardGlow";

export { ACardGlow };
