import { useLayoutEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { WAITS_FOR_DRAWING } from "@ValenceMobile/carrying/WAITS_FOR_DRAWING";
import { useShowsHere } from "@ValenceMobile/carrying/useShowsHere";
import type { ACarriedProps } from "@ValenceMobile/components/ACarried/ACarried.types";

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  shown: { opacity: 1 },
});

/**
 * Where something carried from screen to screen sits on this one — Valence's mark, or a face —
 * drawn here whenever it is this place's turn to show it, and left empty, at its size, while it is
 * shown anywhere else: on the screen before, or flying in above every screen.
 *
 * The newest place ready for a thing is where it goes. Its pictures say when they have been drawn,
 * so a thing flying in is only given over once this place shows it exactly as the copy flying it
 * does, and they draw at once rather than fading in.
 *
 * @param tag - What it is, the same on every screen it is carried between.
 * @param draws - Draws it, here and as the copy carried above the screens.
 * @param adds - Draws what this place shows over it that the place it comes from does not, at the
 *   size it is drawn at as it flies, to fade in over it on the way.
 * @param isReady - Whether it may come here yet, for a place waiting on something else first.
 * @param children - What to draw here in place of `draws`, where the screen shows it differently
 *   from the copy, such as moving.
 */
const ACarried = ({ tag, draws, adds = null, isReady = true, children }: ACarriedProps) => {
  const at = useAnimatedRef();
  const [id] = useState(THE_CARRIED.nameAPlace);
  const [waiting] = useState(() => {
    let pending = 0;

    return {
      isDrawn: () => pending === 0,
      waitFor: () => {
        let isDone = false;

        pending += 1;
        THE_CARRIED.drawn(id, false);

        return () => {
          if (isDone) {
            return;
          }

          isDone = true;
          pending -= 1;

          if (pending === 0) {
            THE_CARRIED.drawn(id, true);
          }
        };
      },
    };
  });
  const latest = useRef({ draws, adds, isReady });
  const isShown = useShowsHere(tag, id);

  useLayoutEffect(() => {
    latest.current = { draws, adds, isReady };
    THE_CARRIED.redraw(id, { draws, adds });
  });

  useLayoutEffect(() => {
    THE_CARRIED.join(id, {
      tag,
      at,
      ...latest.current,
      isDrawn: waiting.isDrawn(),
    });

    return () => {
      THE_CARRIED.leave(id);
    };
  }, [id, tag, at, waiting]);

  useLayoutEffect(() => {
    THE_CARRIED.ready(id, isReady);
  }, [id, isReady]);

  return (
    <WAITS_FOR_DRAWING.Provider value={waiting}>
      <Animated.View ref={at} collapsable={false} style={isShown ? styles.shown : styles.hidden}>
        {children ?? draws()}
      </Animated.View>
    </WAITS_FOR_DRAWING.Provider>
  );
};

ACarried.displayName = "ACarried";

export { ACarried };
