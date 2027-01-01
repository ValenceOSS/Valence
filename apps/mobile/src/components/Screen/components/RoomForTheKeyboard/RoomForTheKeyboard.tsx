import { useEffect } from "react";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { INSIDE_GAP } from "@ValenceMobile/components/Screen/INSIDE_GAP";
import type { RoomForTheKeyboardProps } from "@ValenceMobile/components/Screen/components/RoomForTheKeyboard/RoomForTheKeyboard.types";

const KEYBOARD_TAKES = 250;

const EASES = Easing.out(Easing.cubic);

/**
 * The room a page is given at its foot for a keyboard drawn over it, so the page can be scrolled
 * clear of the keys and what is centred on it is centred in what is left. It goes as the keyboard
 * does, easing away rather than dropping the page back in one step.
 *
 * @param tall - How much of the page the keyboard covers, or nothing while it is down.
 * @param isEasedIn - Whether the room comes as gradually as the keyboard, for a page whose middle
 *   moves with it. Any other page has it at once, as it is out of sight until scrolled to.
 * @param isAfterAGap - Whether the page leaves a gap before each thing on it, which this takes
 *   back so a page with no keyboard is laid out as though it were not there.
 * @param onMade - Told once there is room to scroll into.
 */
const RoomForTheKeyboard = ({ tall, isEasedIn, isAfterAGap, onMade }: RoomForTheKeyboardProps) => {
  const room = useSharedValue(0);

  useEffect(() => {
    const isComing = tall > 0;

    room.set(
      withTiming(
        tall,
        { duration: isComing && !isEasedIn ? 0 : KEYBOARD_TAKES, easing: EASES },
        (isFinished) => {
          if (isFinished === true && isComing) {
            scheduleOnRN(onMade);
          }
        },
      ),
    );
  }, [tall, isEasedIn, onMade, room]);

  const making = useAnimatedStyle(() => ({ height: room.get() }));

  return <Animated.View style={[{ marginTop: isAfterAGap ? -INSIDE_GAP : 0 }, making]} />;
};

RoomForTheKeyboard.displayName = "RoomForTheKeyboard";

export { RoomForTheKeyboard };
