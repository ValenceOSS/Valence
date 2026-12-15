import { useSyncExternalStore } from 'react';

/**
 * Whether the page has opened: the splash has faded away, or was never going to show.
 *
 * @returns Whether the page is open.
 */
const useHasOpened = (): boolean =>
  useSyncExternalStore(
    (onChange) => {
      const watcher = new MutationObserver(onChange);
      watcher.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-opened'],
      });

      return () => {
        watcher.disconnect();
      };
    },
    () => document.documentElement.dataset.opened !== undefined,
    () => false,
  );

export { useHasOpened };
