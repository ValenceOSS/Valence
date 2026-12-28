type SystemUpdater = {
  removeAllListeners: (event: 'update-downloaded') => void;
};

/**
 * Clears what an earlier install that failed left waiting on the system's own updater, since on macOS
 * each attempt adds a listener that quits the app, and two of them would quit it twice.
 *
 * @param updater - The system's updater, as Electron hands it over.
 */
const forgetTheLastInstall = (updater: SystemUpdater): void => {
  updater.removeAllListeners('update-downloaded');
};

export { forgetTheLastInstall };
