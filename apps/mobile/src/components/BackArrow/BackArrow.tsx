import { ChevronDown, ChevronLeft, X } from "@keyline-icons/react-native";
import { useContext } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AGlassCircle } from "@ValenceMobile/components/AGlassCircle/AGlassCircle";
import { CARD_GOES_BACK } from "@ValenceMobile/components/APageStack/CARD_GOES_BACK";
import { IS_A_CARD } from "@ValenceMobile/components/APageStack/IS_A_CARD";
import { CLOCK_LINE } from "@ValenceMobile/platform/CLOCK_LINE";
import { CLOCK_ROW_HIGH } from "@ValenceMobile/platform/CLOCK_ROW_HIGH";
import type { BackArrowProps } from "@ValenceMobile/components/BackArrow/BackArrow.types";
import { t } from "@ValenceI18n/t";

const ON_A_CARD = 14;

const styles = StyleSheet.create({
  clockRow: {
    height: CLOCK_ROW_HIGH,
    justifyContent: "center",
    top: CLOCK_LINE - CLOCK_ROW_HIGH / 2,
  },
  place: { left: 12, position: "absolute" },
});

/**
 * The way back, as an arrow in the top left that stays there while the page beneath it scrolls: on
 * liquid glass where the phone has it, and on a dark disc where it does not, so that it reads over
 * artwork and over a plain page alike. On a page drawn as a card it is a cross instead, as a sheet
 * closes, sitting a little in from the card's rounded top — unless the card took the place of
 * another, when it is an arrow back to that one. On a folding phone whose clock sits at the right
 * of the top, it can go up into the empty rest of that row, level with the clock.
 *
 * @param onBack - Told somebody wants to go back.
 * @param pointsDown - Whether it points down, for a page that rose from below and goes back down.
 * @param isBesideTheClock - Whether it goes up into the row of the clock.
 */
const BackArrow = ({ onBack, pointsDown = false, isBesideTheClock = false }: BackArrowProps) => {
  const room = useSafeAreaInsets();
  const isACard = useContext(IS_A_CARD);
  const goesBack = useContext(CARD_GOES_BACK);
  const closes = isACard && !goesBack;

  return (
    <View
      style={[
        styles.place,
        isBesideTheClock ? styles.clockRow : { top: isACard ? ON_A_CARD : room.top + 4 },
      ]}
    >
      <AGlassCircle
        of={closes ? X : pointsDown ? ChevronDown : ChevronLeft}
        label={closes || pointsDown ? t("common.close") : t("common.back")}
        onPress={onBack}
      />
    </View>
  );
};

BackArrow.displayName = "BackArrow";

export { BackArrow };
