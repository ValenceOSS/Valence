import { useCallback, useEffect, useRef } from 'react';
import { useMenuButton } from '@ValenceTv/navigation/useMenuButton';
import type { useMenuToClose as onTheTelevision } from '@ValenceTv/navigation/useMenuToClose';

/**
 * Takes the remote's Back button to close something open over a screen in a television's browser,
 * which hears Back the same way whatever lies beneath. It listens from the moment it opens until it
 * closes, whatever is drawn again in between, so the last thing opened hears Back first.
 *
 * @param onClose - What closing does.
 */
const useMenuToClose: typeof onTheTelevision = (onClose) => {
  const latest = useRef(onClose);

  useEffect(() => {
    latest.current = onClose;
  });

  const close = useCallback(() => {
    latest.current();
  }, []);

  useMenuButton(close);
};

export { useMenuToClose };
