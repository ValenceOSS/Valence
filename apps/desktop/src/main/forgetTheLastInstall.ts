import type { EventEmitter } from "node:events";

type Listener = ReturnType<EventEmitter["listeners"]>[number];

type SystemUpdater = {
  listeners(event: "update-downloaded"): Listener[];
  removeListener(event: "update-downloaded", listener: Listener): void;
};

/**
 * Clears what an earlier install that failed left waiting on the system's own updater, since on macOS
 * each attempt adds a listener that quits the app, and two of them would quit it twice.
 *
 * Called before the first install, so that what the updater library listens with for itself is known
 * and kept.
 *
 * @param updater - The system's updater, as Electron hands it over.
 * @returns The way to clear what the last attempt added.
 */
const forgetTheLastInstall = (updater: SystemUpdater): (() => void) => {
  const kept = new Set(updater.listeners("update-downloaded"));

  return () => {
    for (const listener of updater.listeners("update-downloaded")) {
      if (!kept.has(listener)) {
        updater.removeListener("update-downloaded", listener);
      }
    }
  };
};

export { forgetTheLastInstall };
