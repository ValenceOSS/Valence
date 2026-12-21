import { useLayoutEffect } from 'react';
import { GestureStateManager, usePanGesture } from 'react-native-gesture-handler';
import { ReduceMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SWIPING_BACK } from '@ValenceMobile/components/APageStack/SWIPING_BACK';
import { shareOf } from '@ValenceMobile/components/APageStack/shareOf';
import { SPRINGS } from '@ValenceMobile/theme/SPRINGS';

const HOME = { ...SPRINGS.liquid, overshootClamping: true, reduceMotion: ReduceMotion.Never };

const MILLISECONDS_A_SECOND = 1000;

/**
 * A swipe from the left edge of what it is put on that goes back, as an iPhone's does: what is
 * shown follows the finger, and once let go carries on off at the speed it was going if it was
 * pulled far or fast enough, going back once it is off, or springs home if not. It goes from where
 * the first finger went down, and does not go back if by the time it is off there is nowhere to go
 * back to, as when something else went back first. Whatever takes over from it puts how far it was
 * pulled back to nothing.
 *
 * @param isOn - Whether there is somewhere to go back to.
 * @param wide - How wide what it is put on is.
 * @param onBack - Told to go back.
 * @returns The swipe, and how far what is shown has been pulled.
 */
const useSwipeBack = (isOn: boolean, wide: number, onBack: () => void) => {
  const pulled = useSharedValue(0);
  const canSwipe = useSharedValue(isOn);
  const fromX = useSharedValue(0);
  const fromY = useSharedValue(0);

  useLayoutEffect(() => {
    canSwipe.set(isOn);
  }, [isOn, canSwipe]);

  const swipe = usePanGesture({
    testID: 'swipeBackHere',
    manualActivation: true,
    onTouchesDown: (event) => {
      'worklet';
      const touch = event.changedTouches[0];

      if (touch !== undefined && event.allTouches.length === 1) {
        fromX.set(touch.x);
        fromY.set(touch.y);
      }
    },
    onTouchesMove: (event) => {
      'worklet';
      const touch = event.allTouches[0];

      if (touch === undefined) {
        return;
      }

      if (!canSwipe.get() || fromX.get() >= SWIPING_BACK.edge) {
        GestureStateManager.fail(event.handlerTag);

        return;
      }

      const dx = touch.x - fromX.get();
      const dy = touch.y - fromY.get();

      if (dx > SWIPING_BACK.startsAfter && Math.abs(dy) < dx) {
        GestureStateManager.activate(event.handlerTag);
      }
    },
    onUpdate: (event) => {
      'worklet';
      pulled.set(Math.max(event.translationX, 0));
    },
    onDeactivate: (event) => {
      'worklet';
      const isGoing =
        !event.canceled &&
        (shareOf(event.translationX, wide) > SWIPING_BACK.goesPast ||
          event.velocityX / MILLISECONDS_A_SECOND > SWIPING_BACK.goesFasterThan);

      pulled.set(
        withSpring(isGoing ? wide : 0, { ...HOME, velocity: event.velocityX }, (isThere) => {
          'worklet';

          if (isGoing && isThere === true && canSwipe.get()) {
            scheduleOnRN(onBack);
          }
        }),
      );
    },
  });

  return { swipe, pulled };
};

export { useSwipeBack };
