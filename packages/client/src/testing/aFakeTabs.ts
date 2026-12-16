import type { TabsChannel } from '@ValenceClient/profiles/TabsChannel';

/**
 * Tabs of the app that hear one another, as a browser's broadcast channel joins them: what one says
 * reaches every other, a moment later, and never itself.
 *
 * @returns A way to open another tab's end of the channel.
 */
const aFakeTabs = () => {
  const listeners = new Map<number, Set<(said: string) => void>>();
  let next = 0;

  return {
    open: (): TabsChannel => {
      const id = next;
      const own = new Set<(said: string) => void>();

      next += 1;
      listeners.set(id, own);

      return {
        post: (said) => {
          for (const [other, heard] of listeners) {
            if (other !== id) {
              for (const listener of heard) {
                queueMicrotask(() => {
                  listener(said);
                });
              }
            }
          }
        },
        hear: (listener) => {
          own.add(listener);

          return () => {
            own.delete(listener);
          };
        },
      };
    },
  };
};

export { aFakeTabs };
