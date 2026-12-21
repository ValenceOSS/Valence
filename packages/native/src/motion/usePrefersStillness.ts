import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

let lastKnown = false;

void AccessibilityInfo.isReduceMotionEnabled().then(
  (still) => {
    lastKnown = still;
  },
  () => undefined,
);

/**
 * Whether somebody has asked their phone or television to cut down on motion, as the web asks the browser, so a
 * screen can let things simply appear instead of flying into place.
 *
 * The setting is asked for as soon as the app loads and remembered, so a screen drawn after the
 * answer came starts from it rather than assuming motion is fine for its first moments, and it
 * follows the setting if it is changed while the screen is up, except in a browser, where React
 * Native offers no way to follow it and the answer is read once.
 *
 * @returns Whether to keep still.
 */
const usePrefersStillness = (): boolean => {
  const [isStill, setIsStill] = useState(() => lastKnown);

  useEffect(() => {
    let isGone = false;

    void AccessibilityInfo.isReduceMotionEnabled().then((still) => {
      lastKnown = still;

      if (!isGone) {
        setIsStill(still);
      }
    });

    if (Platform.OS === 'web') {
      return () => {
        isGone = true;
      };
    }

    const listening = AccessibilityInfo.addEventListener('reduceMotionChanged', (still) => {
      lastKnown = still;
      setIsStill(still);
    });

    return () => {
      isGone = true;
      listening.remove();
    };
  }, []);

  return isStill;
};

export { usePrefersStillness };
