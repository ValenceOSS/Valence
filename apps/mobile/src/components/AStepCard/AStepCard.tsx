import Animated from "react-native-reanimated";
import { STEP_GOES } from "@ValenceMobile/carrying/STEP_GOES";
import { STEP_GOES_FOR } from "@ValenceMobile/carrying/STEP_GOES_FOR";
import { STEP_MOVES } from "@ValenceMobile/carrying/STEP_MOVES";
import { ARising } from "@ValenceMobile/components/ARising/ARising";
import type { AStepCardProps } from "@ValenceMobile/components/AStepCard/AStepCard.types";

/**
 * One card of a step of a page, which fades as the step is left and rises in once the step before
 * has gone, the cards of a step one after another, while those that stay slide to their new places.
 * Given a key of its step, so a new step is a new card.
 *
 * @param children - The card.
 * @param turn - How many cards of the step arrive before it.
 * @param isArrived - Whether it is in place already, as the first step is when the page opens.
 */
const AStepCard = ({ children, turn = 0, isArrived }: AStepCardProps) => (
  <Animated.View layout={STEP_MOVES} exiting={STEP_GOES}>
    <ARising turn={turn} after={STEP_GOES_FOR} isArrived={isArrived}>
      {children}
    </ARising>
  </Animated.View>
);

AStepCard.displayName = "AStepCard";

export { AStepCard };
