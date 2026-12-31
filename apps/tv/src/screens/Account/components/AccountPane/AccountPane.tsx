import { useContext, useEffect } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { EdgeFade } from "@ValenceTv/components/EdgeFade/EdgeFade";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { ClosesOnMenu } from "@ValenceTv/screens/Account/components/ClosesOnMenu/ClosesOnMenu";
import { ACCOUNT_LAYOUT } from "@ValenceTv/screens/Account/ACCOUNT_LAYOUT";
import { CoversTheBar } from "@ValenceTv/screens/Account/CoversTheBar";
import { HoldsThePane } from "@ValenceTv/screens/Account/HoldsThePane";
import { ShowsThePane } from "@ValenceTv/screens/Account/ShowsThePane";
import { lineFor } from "@ValenceTv/theme/lineFor";
import { tokens } from "@ValenceTv/theme/tokens";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import type { AccountPaneProps } from "@ValenceTv/screens/Account/components/AccountPane/AccountPane.types";

/**
 * Where one page of somebody's account is drawn, to the right of the list of pages: its name, and
 * beneath it what is on it, scrolling where it runs long. A list a page opens to choose from sits
 * over the whole account and dims the bar above it, as the player's settings do; Menu closes it,
 * and so does the page going out of sight.
 *
 * @param title - The page's name.
 * @param children - What is on the page.
 * @param list - A list to choose from open over the account, or nothing.
 * @param onCloseList - What closing the list does: handing the remote back to the row that opened
 *   it before the list goes, so it does not fall to the first row of the account.
 */
const AccountPane = ({ title, children, list = null, onCloseList }: AccountPaneProps) => {
  const isOpen = list !== null;
  const coverTheBar = useContext(CoversTheBar);
  const holdThePane = useContext(HoldsThePane);
  const isShown = useContext(ShowsThePane);

  useEffect(() => {
    if (isOpen && !isShown) {
      onCloseList?.();
    }
  }, [isOpen, isShown, onCloseList]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    coverTheBar(true);

    return () => {
      coverTheBar(false);
    };
  }, [isOpen, coverTheBar]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <FocusGuide ref={holdThePane} isRemembering style={styles.pane}>
        <EdgeFade edge="top" reach={0.06} style={styles.fill}>
          <EdgeFade edge="bottom" reach={0.08} style={styles.fill}>
            <ScrollView style={styles.fill} contentContainerStyle={styles.inside}>
              <Text style={styles.title}>{title}</Text>
              {children}
            </ScrollView>
          </EdgeFade>
        </EdgeFade>
      </FocusGuide>

      {list}

      {isOpen && onCloseList !== undefined ? <ClosesOnMenu onClose={onCloseList} /> : null}
    </View>
  );
};

AccountPane.displayName = "AccountPane";

const styles = StyleSheet.create({
  pane: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: ACCOUNT_LAYOUT.paneLeft - ACCOUNT_LAYOUT.room,
    right: tokens.space.edge - ACCOUNT_LAYOUT.room,
  },
  fill: { flex: 1 },
  inside: {
    gap: tokens.space.sm,
    paddingTop: ACCOUNT_LAYOUT.top,
    paddingBottom: tokens.space.xl,
    paddingHorizontal: ACCOUNT_LAYOUT.room,
  },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.title,
    lineHeight: lineFor(tokens.type.title),
    fontWeight: "700",
    marginBottom: tokens.space.sm,
  },
});

export { AccountPane };
