import { useEffect, useRef } from 'react';
import { BackHandler, TVEventControl } from 'react-native';
import { menuKeyClaims } from '@ValenceTv/navigation/menuKeyClaims';

/**
 * Takes the remote's Menu button to close something open over a screen — a panel, a reader — while
 * it is open, whether or not the screen beneath holds the button itself.
 *
 * A part of the bar on an Apple TV leaves Menu to the system, which answers by leaving the app, so
 * whatever is open over it asks for the button while it is open and gives it back as it closes,
 * unless the screen beneath or something else still open over it is holding it.
 *
 * It listens from the moment it opens until it closes, whatever is drawn again in between, so the
 * last thing opened hears Menu first.
 *
 * @param onClose - What closing does.
 */
const useMenuToClose = (onClose: () => void): void => {
  const latest = useRef(onClose);

  useEffect(() => {
    latest.current = onClose;
  });

  useEffect(() => {
    menuKeyClaims.overlays += 1;
    TVEventControl.enableTVMenuKey();

    const listening = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();

      return true;
    });

    return () => {
      listening.remove();
      menuKeyClaims.overlays -= 1;

      if (menuKeyClaims.overlays === 0 && !menuKeyClaims.isScreenHolding) {
        TVEventControl.disableTVMenuKey();
      }
    };
  }, []);
};

export { useMenuToClose };
