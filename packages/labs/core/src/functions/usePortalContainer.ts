import { useSyncExternalStore } from 'react';

const follow = (onChange: () => void): (() => void) => {
  document.addEventListener('fullscreenchange', onChange);
  return () => {
    document.removeEventListener('fullscreenchange', onChange);
  };
};

const fullScreenElement = (): HTMLElement | undefined =>
  document.fullscreenElement instanceof HTMLElement ? document.fullscreenElement : undefined;

const onTheServer = (): HTMLElement | undefined => undefined;

/**
 * Where a popup should be drawn: inside whatever fills the screen, since the rest of the page is hidden while something does, and otherwise the page's own default.
 *
 * @returns The element filling the screen, or nothing.
 */
const usePortalContainer = (): HTMLElement | undefined =>
  useSyncExternalStore(follow, fullScreenElement, onTheServer);

export { usePortalContainer };
