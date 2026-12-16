import { join } from 'node:path';
import { app, BrowserWindow, ipcMain, nativeTheme, net, powerSaveBlocker } from 'electron';
import type { Tray } from 'electron';
import { autoUpdater } from 'electron-updater';
import { answerAboutThisLaunch } from '@ValenceDesktop/main/answerAboutThisLaunch';
import { answerAboutPreferences } from '@ValenceDesktop/main/answerAboutPreferences';
import {
  CHANGE_SERVER,
  GO_TO_THE_SERVER,
  NOW_WATCHING,
} from '@ValenceDesktop/main/preferenceChannels';
import { openTheWindow } from '@ValenceDesktop/main/openTheWindow';
import { showTheAppIcon } from '@ValenceDesktop/main/showTheAppIcon';
import { APP_ICON_KEY } from '@ValenceClient/shell/APP_ICON_KEY';
import { openTheUpdateWindow } from '@ValenceDesktop/main/openTheUpdateWindow';
import { theInstallMark } from '@ValenceDesktop/main/theInstallMark';
import { wait } from '@ValenceCore/functions/wait';
import { openTheDebuggingPort } from '@ValenceDesktop/main/openTheDebuggingPort';
import { recordMemoryUse } from '@ValenceDesktop/main/recordMemoryUse';
import { theApplicationMenu } from '@ValenceDesktop/main/theApplicationMenu';
import { theDockIcon } from '@ValenceDesktop/main/theDockIcon';
import { askToNotify } from '@ValenceDesktop/main/askToNotify';
import { showTheUnreadCount } from '@ValenceDesktop/main/showTheUnreadCount';
import { tellDiscord } from '@ValenceDesktop/main/tellDiscord';
import { isADevBuild } from '@ValenceDesktop/main/isADevBuild';
import { takeTheStatusDownWithTheWindow } from '@ValenceDesktop/main/takeTheStatusDownWithTheWindow';
import { whatIsPlaying } from '@ValenceDesktop/main/whatIsPlaying';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import { theWindowsOwnMenu } from '@ValenceDesktop/main/theWindowsOwnMenu';
import { theTray } from '@ValenceDesktop/main/theTray';
import {
  forgetTheServerAddress,
  THE_SERVER_ADDRESS,
  theServerAddress,
} from '@ValenceDesktop/main/theServerAddress';
import {
  FOUND_A_VALENCE,
  IS_THIS_A_VALENCE,
  NEARBY_CHANGED,
  WHAT_IS_BEHIND_IT,
  WHAT_IS_IT_CALLED,
  WHAT_IS_NEARBY,
  WHAT_WAS_FOUND,
} from '@ValenceDesktop/main/discoveryChannels';
import { listenForValences } from '@ValenceDesktop/main/listenForValences';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';
import {
  GIVE_ONE_NAMED_MILLISECONDS,
  isAValence,
  keepLookingForAValence,
  lookForAValence,
} from '@ValenceDesktop/main/lookForAValence';
import { carryOldKeysOver } from '@ValenceClient/platform/carryOldKeysOver';
import { thePreferenceFile } from '@ValenceDesktop/main/thePreferenceFile';
import { showTheApplication } from '@ValenceDesktop/main/showTheApplication';
import { claimTheScheme, serveTheApplication } from '@ValenceDesktop/main/serveTheApplication';
import { carryTheSessionToTheSocket } from '@ValenceDesktop/main/carryTheSessionToTheSocket';
import { answerAboutHeldFiles } from '@ValenceDesktop/main/answerAboutHeldFiles';
import { answerAboutListeningFiles } from '@ValenceDesktop/main/answerAboutListeningFiles';
import { answerAboutPasskeys } from '@ValenceDesktop/main/answerAboutPasskeys';
import { theHeldFolder } from '@ValenceDesktop/main/theHeldFolder';
import { theHeldIndex } from '@ValenceDesktop/main/theHeldIndex';
import { theHeldLibrary } from '@ValenceDesktop/main/theHeldLibrary';
import { theServerReach } from '@ValenceDesktop/main/theServerReach';
import { followTheUpdates } from '@ValenceDesktop/main/followTheUpdates';
import type { FollowedUpdates } from '@ValenceDesktop/main/followTheUpdates';
import { theUpdateLog } from '@ValenceDesktop/main/theUpdateLog';
import {
  DOWNLOAD_THE_UPDATE,
  UPDATE_CHANGED,
  WHAT_UPDATE_IS_KNOWN,
} from '@ValenceDesktop/main/updateChannels';
import type { AskingTheServer } from '@ValenceDesktop/main/keepADownload';
import {
  WHAT_THIS_COMPUTER_IS_CALLED,
  WHAT_VERSION_THIS_IS,
  IS_IT_A_DEV_BUILD,
} from '@ValenceDesktop/main/aboutChannels';
import { theComputersName } from '@ValenceDesktop/main/theComputersName';
import { SET_UNREAD_BADGE } from '@ValenceDesktop/main/notificationChannels';
import { SHOW_THE_WINDOW_CONTROLS } from '@ValenceDesktop/main/windowChannels';
import { showTheWindowControls } from '@ValenceDesktop/main/showTheWindowControls';
import { answerAboutTheFrame } from '@ValenceDesktop/main/answerAboutTheFrame';
import { answerAboutTheScreen } from '@ValenceDesktop/main/answerAboutTheScreen';
import { z } from 'zod';
import { say } from '@ValenceI18n/say';
import { readServerBrand } from '@ValenceClient/session/readServerBrand';
import { pictureAsADataAddress } from '@ValenceDesktop/main/pictureAsADataAddress';
import { backdropAddressOf } from '@ValenceClient/session/backdropAddressOf';
import { PICTURE_LIMITS } from '@ValenceContracts/constants/PICTURE_LIMITS';

const WHERE_IT_HAS_ALWAYS_BEEN = say('common.valence');

const ASK_AGAIN_EVERY = 15_000;

const SHOW_THE_UPDATE_FOR = 1200;

/**
 * Asks Valence for something from out here, where none of a page's rules apply.
 *
 * Wrapped rather than handed over as it stands, because passing a method around detached from what
 * it belongs to is how it ends up called with the wrong `this` — and because what the rest of this
 * wants is the narrow thing it actually calls rather than everything a fetch can do.
 *
 * @param where - The address.
 * @param how - What to send.
 * @returns The answer.
 */
const askValence: AskingTheServer = (where, how) => net.fetch(where, how);

app.setName(say('common.valence'));

/**
 * Keeps this client's own files where they already are, under the application's first name.
 *
 * The application's name decides where Electron puts its user data, and its user data is where the
 * session cookie lives. Renaming it therefore signs everybody out and forgets which server they had
 * chosen — quietly, at the moment they open a version that is only supposed to look different.
 *
 * So the name changes and the path does not. Moving it is a decision of its own, wants a migration
 * that carries the old directory across, and is not this.
 */
const keepThisClientsFilesWhereTheyAre = (): void => {
  app.setPath('userData', join(app.getPath('appData'), WHERE_IT_HAS_ALWAYS_BEEN));
};

keepThisClientsFilesWhereTheyAre();

claimTheScheme();

openTheDebuggingPort();

let theWindow: BrowserWindow | null = null;

let tray: Tray | null = null;

let stopLooking: (() => void) | null = null;

let whatWasFound: string[] = [];

let whatIsNearby: NearbyValence[] = [];

/**
 * Offers a server found on this machine to the screen that asks which Valence is somebody's.
 *
 * @param address - Where it answered.
 */
const offerFromThisMachine = (address: string): void => {
  if (whatWasFound.includes(address)) {
    return;
  }

  whatWasFound = [...whatWasFound, address];

  if (theWindow !== null && !theWindow.isDestroyed()) {
    theWindow.webContents.send(FOUND_A_VALENCE, address);
  }
};

/**
 * Offers what is heard on the network to the same screen, as the whole of what is there now — so a
 * server that said goodbye leaves it as surely as one that announced itself arrives.
 *
 * @param nearby - Every server on the network that has answered and not yet said goodbye.
 */
const offerFromTheNetwork = (nearby: NearbyValence[]): void => {
  whatIsNearby = nearby;

  if (theWindow !== null && !theWindow.isDestroyed()) {
    theWindow.webContents.send(NEARBY_CHANGED, nearby);
  }
};

/**
 * Finds this machine's Valence, and offers it rather than deciding with it.
 *
 * Nobody should have to type the address of a server running on the machine they are sitting at. But
 * finding one is not the same as it being theirs — somebody may run two, or be setting one up while
 * watching another — so what is found is offered on the screen that asks, as something to press
 * instead of something to type.
 *
 * Looked for once on the way up, and then quietly for a minute more while that screen is on show,
 * because a server started at the same moment as this client has not finished starting when the
 * client is ready to ask. One that turns up late appears on the screen the moment it does.
 */
const findAValence = async (): Promise<void> => {
  if (theServerAddress() !== '') {
    return;
  }

  const here = await lookForAValence();

  if (here !== null) {
    offerFromThisMachine(here);

    return;
  }

  stopLooking?.();
  stopLooking = keepLookingForAValence(offerFromThisMachine);
};

/**
 * Carries what this machine already remembers to the names it is remembered under now.
 *
 * The window does this for itself as it installs its platform, and this process cannot wait for it:
 * it reads which server was chosen before there is a window at all, to know what to open. Read a
 * moment too early, that key is absent and the client asks all over again for something it was
 * already told.
 *
 * The same file either way, so whichever gets there first does the work and the other finds it done.
 */
const carryWhatThisMachineRemembers = (): void => {
  const file = thePreferenceFile();

  carryOldKeysOver({ read: file.read, write: file.write, forget: file.forget });
};

/**
 * Brings the window this process already has to the front, for somebody who opened Valence again
 * rather than finding the one already running.
 */
const comeForward = (): void => {
  if (theWindow === null || theWindow.isDestroyed()) {
    return;
  }

  if (theWindow.isMinimized()) {
    theWindow.restore();
  }

  theWindow.show();
  theWindow.focus();
};

const start = async (): Promise<void> => {
  await app.whenReady();

  recordMemoryUse();
  carryWhatThisMachineRemembers();

  const held = theHeldFolder(app.getPath('userData'));

  const reach = theServerReach({
    where: theServerAddress,
    fetching: askValence,
    every: ASK_AGAIN_EVERY,
  });

  const library = theHeldLibrary({
    folder: held,
    index: theHeldIndex(),
    where: theServerAddress,
    fetching: askValence,
    now: () => new Date().toISOString(),
  });

  serveTheApplication(reach, held);

  const log = theUpdateLog(app.getPath('userData'));
  const installMark = theInstallMark(app.getPath('userData'));
  const installed = installMark.take();

  if (installed !== null) {
    log(
      installed === app.getVersion()
        ? `Started on ${installed} after installing it`
        : `Started on ${app.getVersion()} after installing ${installed}, which did not take`,
    );
  }

  const finishing =
    installed === app.getVersion()
      ? openTheUpdateWindow('finishing', installed)
          .then(async (window) => {
            await wait(SHOW_THE_UPDATE_FOR);

            return window;
          })
          .catch(() => null)
      : null;
  carryTheSessionToTheSocket();

  answerAboutPreferences((key) => {
    if (key === THE_SERVER_ADDRESS && theServerAddress() !== '') {
      reach.noteReached();
    }

    if (key === APP_ICON_KEY) {
      showTheAppIcon(theWindow, thePreferenceFile().read(APP_ICON_KEY));
    }
  });

  nativeTheme.on('updated', () => {
    showTheAppIcon(theWindow, thePreferenceFile().read(APP_ICON_KEY));
  });

  const beginTheLaunchAgain = answerAboutThisLaunch();

  answerAboutHeldFiles(library, reach, (channel, said) => {
    if (theWindow !== null && !theWindow.isDestroyed()) {
      theWindow.webContents.send(channel, said);
    }
  });

  answerAboutListeningFiles({
    folder: held,
    where: theServerAddress,
    fetching: askValence,
    tell: (channel, said) => {
      if (theWindow !== null && !theWindow.isDestroyed()) {
        theWindow.webContents.send(channel, said);
      }
    },
  });

  answerAboutPasskeys();

  reach.whenChanged((isReachable) => {
    if (isReachable) {
      void library.carryOnWhereItLeftOff();
    }
  });

  app.on('will-quit', () => {
    reach.stop();
  });

  ipcMain.on(WHAT_WAS_FOUND, (event) => {
    event.returnValue = whatWasFound;
  });

  ipcMain.on(WHAT_IS_NEARBY, (event) => {
    event.returnValue = whatIsNearby;
  });

  const stopListening = listenForValences({
    onChange: offerFromTheNetwork,
    onThisMachine: offerFromThisMachine,
  });

  app.on('will-quit', stopListening);

  ipcMain.handle(IS_THIS_A_VALENCE, async (_event, address: JsonValue) =>
    typeof address === 'string' ? isAValence(address, GIVE_ONE_NAMED_MILLISECONDS) : false,
  );

  ipcMain.handle(WHAT_IS_IT_CALLED, async (_event, address: JsonValue) => {
    if (typeof address !== 'string') {
      return null;
    }

    const brand = await readServerBrand(address, (input, init) =>
      net.fetch(input instanceof Request ? input : input.toString(), init),
    );

    return brand === null || brand.logo === null
      ? brand
      : {
          ...brand,
          logo: await pictureAsADataAddress(
            brand.logo,
            PICTURE_LIMITS.brandLogo.mostBytes,
            (logo, init) => net.fetch(logo, init),
          ),
        };
  });

  ipcMain.handle(WHAT_IS_BEHIND_IT, async (_event, address: JsonValue) =>
    typeof address === 'string'
      ? pictureAsADataAddress(
          backdropAddressOf(address),
          PICTURE_LIMITS.splashscreen.mostBytes,
          (picture, init) => net.fetch(picture, init),
        )
      : null,
  );

  const changeServer = () => {
    const leaving = URL.parse(theServerAddress());

    if (leaving !== null && theWindow !== null) {
      void theWindow.webContents.session
        .clearStorageData({ origin: leaving.origin, storages: ['cookies'] })
        .catch(() => undefined);
    }

    forgetTheServerAddress();

    void findAValence();

    if (theWindow !== null) {
      void showTheApplication(theWindow);
    }
  };

  ipcMain.on(GO_TO_THE_SERVER, () => {
    if (theWindow !== null) {
      void showTheApplication(theWindow);
    }
  });

  theDockIcon();
  askToNotify();

  ipcMain.on(CHANGE_SERVER, changeServer);

  let updates: FollowedUpdates | null = null;

  if (app.isPackaged) {
    const write = (message?: string | Error): void => {
      log(message instanceof Error ? message.message : (message ?? ''));
    };

    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;
    autoUpdater.logger = { info: write, warn: write, error: write };

    const testFeed = process.env.VALENCE_UPDATE_FEED_URL;

    if (testFeed !== undefined) {
      autoUpdater.setFeedURL({ provider: 'generic', url: testFeed });
    }

    const followed = followTheUpdates({
      updater: autoUpdater,
      log,
      onChange: (update) => {
        if (theWindow !== null && !theWindow.isDestroyed()) {
          theWindow.webContents.send(UPDATE_CHANGED, update);
        }
      },
      beforeInstalling: async (version) => {
        const over =
          theWindow === null || theWindow.isDestroyed() ? undefined : theWindow.getBounds();

        await openTheUpdateWindow('installing', version, over);

        if (theWindow !== null && !theWindow.isDestroyed()) {
          theWindow.hide();
        }

        installMark.leave(version);

        await wait(SHOW_THE_UPDATE_FOR);
      },
    });

    updates = followed;

    app.on('will-quit', () => {
      followed.stop();
    });
  }

  ipcMain.on(WHAT_UPDATE_IS_KNOWN, (event) => {
    event.returnValue = updates?.now() ?? { kind: 'none' };
  });

  ipcMain.on(WHAT_VERSION_THIS_IS, (event) => {
    event.returnValue = app.getVersion();
  });

  ipcMain.on(IS_IT_A_DEV_BUILD, (event) => {
    event.returnValue = isADevBuild(app.isPackaged, app.getVersion());
  });

  const computersName = theComputersName();

  ipcMain.on(WHAT_THIS_COMPUTER_IS_CALLED, (event) => {
    event.returnValue = computersName;
  });

  ipcMain.on(DOWNLOAD_THE_UPDATE, () => {
    updates?.download();
  });

  ipcMain.on(SET_UNREAD_BADGE, (_event, count, picture) => {
    showTheUnreadCount(
      theWindow,
      z.number().int().nonnegative().catch(0).parse(count),
      z
        .string()
        .startsWith('data:image/png;base64,')
        .max(200_000)
        .nullable()
        .catch(null)
        .parse(picture),
    );
  });

  let areControlsShown = true;

  ipcMain.on(SHOW_THE_WINDOW_CONTROLS, (_event, isShown) => {
    areControlsShown = z.boolean().catch(true).parse(isShown);

    if (theWindow !== null) {
      showTheWindowControls(theWindow, areControlsShown, process.platform);
    }
  });

  const discord = tellDiscord(app.getPath('temp'), Date.now(), {
    version: app.getVersion(),
    isADevBuild: isADevBuild(app.isPackaged, app.getVersion()),
  });

  const openAWindow = (showAfter?: Promise<void>): BrowserWindow => {
    const window = openTheWindow(showAfter);

    showTheAppIcon(window, thePreferenceFile().read(APP_ICON_KEY));

    takeTheStatusDownWithTheWindow(window, discord);

    areControlsShown = true;

    theWindowsOwnMenu(window);

    answerAboutTheFrame(window);

    answerAboutTheScreen(window, powerSaveBlocker);

    const showWhatWasAskedFor = (): void => {
      showTheWindowControls(window, areControlsShown, process.platform);
    };

    window.on('leave-full-screen', showWhatWasAskedFor);
    window.on('leave-html-full-screen', showWhatWasAskedFor);

    return window;
  };

  ipcMain.on(NOW_WATCHING, (_event, said: JsonValue) => {
    discord.about(whatIsPlaying(JsonValueSchema.catch(null).parse(said)));
  });

  app.on('will-quit', () => {
    discord.close();
  });

  const checkForUpdates = updates === null ? undefined : updates.checkNow;

  theApplicationMenu({
    changeServer,
    hasDevTools: !app.isPackaged,
    ...(checkForUpdates === undefined ? {} : { checkForUpdates }),
  });

  tray = checkForUpdates === undefined ? null : theTray(checkForUpdates);

  app.on('will-quit', () => {
    tray?.destroy();
  });

  theWindow = openAWindow(finishing?.then(() => undefined));

  theWindow.once('show', () => {
    void finishing?.then((window) => {
      window?.close();
    });
  });

  await findAValence();
  await showTheApplication(theWindow);

  await library.carryOnWhereItLeftOff();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      beginTheLaunchAgain();
      theWindow = openAWindow();

      void showTheApplication(theWindow);
    }
  });

  app.on('second-instance', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      beginTheLaunchAgain();
      theWindow = openAWindow();

      void showTheApplication(theWindow);

      return;
    }

    comeForward();
  });
};

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

/**
 * Whether this is the only Valence running on this machine, which it must be: two on one set of
 * files both carry on the same downloads into the same files and both write the same preferences.
 * A second launch hands over to the first and goes, and the first comes forward, opening a window
 * where every one was closed, as macOS leaves an application running. Only an installed app holds to this; the
 * development build shares its files with the installed one on purpose, to sign in as it is.
 *
 * @returns Whether this process may carry on.
 */
const isTheOnlyOne = (): boolean => !app.isPackaged || app.requestSingleInstanceLock();

if (isTheOnlyOne()) {
  void start();
} else {
  app.quit();
}
