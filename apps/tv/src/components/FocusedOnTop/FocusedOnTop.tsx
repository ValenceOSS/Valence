import { useContext, useId, useMemo, useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import { grownCards } from "@ValenceTv/focus/grownCards";
import { HoldersAround } from "@ValenceTv/focus/HoldersAround";
import type { FocusedOnTopProps } from "@ValenceTv/components/FocusedOnTop/FocusedOnTop.types";

/**
 * Holds a card in a row or a grid, and draws it above its neighbours once the card has grown past the
 * gap beside it, so it covers them rather than slipping under the next one along. It is raised only
 * when the card grows, after the remote has rested, and never as the remote moves: raising a holder
 * reorders it among its neighbours, and doing that while the remote is moving loses the remote's
 * place. It stands in for a list's own holder of each card, laid out where the list says and telling
 * it where it went.
 *
 * @param style - How the list lays it out.
 * @param onLayout - Told where the list put it.
 * @param children - The card.
 */
const FocusedOnTop = ({ style, onLayout, children }: FocusedOnTopProps) => {
  const holder = useId();
  const around = useContext(HoldersAround);
  const holders = useMemo(() => [...around, holder], [around, holder]);
  const isOnTop = useSyncExternalStore(grownCards.subscribe, () => grownCards.isRaised(holder));

  return (
    <View
      style={[style, isOnTop && styles.onTop]}
      {...(onLayout === undefined ? {} : { onLayout })}
    >
      <HoldersAround.Provider value={holders}>{children}</HoldersAround.Provider>
    </View>
  );
};

FocusedOnTop.displayName = "FocusedOnTop";

const styles = StyleSheet.create({
  onTop: { zIndex: 1 },
});

export { FocusedOnTop };
