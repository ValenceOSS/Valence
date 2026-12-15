import { app, BrowserWindow, shell } from 'electron';
import { join } from 'node:path';
import { aServerPageFor } from '@ValenceDesktop/main/aServerPageFor';
import { opensOutside } from '@ValenceDesktop/main/opensOutside';
import { staysInTheApplication } from '@ValenceDesktop/main/staysInTheApplication';
import { theServerAddress } from '@ValenceDesktop/main/theServerAddress';
import { theNativeModule } from '@ValenceDesktop/main/theNativeModule';

const WIDTH = 1280;

const HEIGHT = 800;

const MINIMUM_WIDTH = 880;

const MINIMUM_HEIGHT = 560;

const IS_MAC = process.platform === 'darwin';

/**
 * Opens the one window this client is, and puts the application in it.
 *
 * `nodeIntegration` off and `contextIsolation` on, which is what keeps the page a page: everything
 * it can do to the machine is the short list the preload script hands it, rather than everything
 * Node can do. A media client loads artwork and subtitles from a server somebody else runs, so this
 * is not a formality. The page also runs in Chromium's sandbox, so even a flaw in the renderer reaches
 * no further than the sandbox lets it; the preload is bundled whole for that, needing only Electron.
 *
 * The frame is hidden so the window reads as an application rather than as a browser. On macOS the
 * traffic lights are inset to clear the bar the application draws along its top. Elsewhere there is
 * no menu bar, and minimise, maximise and close are drawn by the page in that bar rather than laid
 * over it by the system, so they look like the rest of it and keep their place at any size. On a Mac
 * the window is frosted glass, turning solid while it is in the background as the system's own
 * windows do, showing through the bar and the border the page leaves round itself, with the line macOS draws under a title bar taken
 * away.
 *
 * The developer tools are shut in an installed build, shortcut and menu alike. Leaving only the menu
 * item out would leave `F12` and `Ctrl+Shift+I` opening them, so the window refuses them itself.
 *
 * The icon is given for the platforms that take one from the window. macOS takes its from the bundle
 * instead, which the packaging config points at the same file.
 *
 * It is shown once its page has drawn, and not before whatever it is told to wait for: just after an
 * update, the small window saying so has a moment of its own first, rather than opening and being
 * covered by this one in the same instant.
 *
 * A page asking for a new window is a link somewhere outside Valence, such as its documentation,
 * and goes to the system's own browser rather than to a bare window of this one.
 *
 * A page of the server's own that the window is sent to, such as where a plugin connects somebody's
 * account elsewhere, opens in their browser too, since it may go on to another site this window
 * cannot follow.
 *
 * Anywhere else the window is sent is refused, and a web page among them opens in the browser
 * instead, so the window only ever holds the application and the preload script is only ever
 * handed to it.
 *
 * @param showAfter - What has to be done before the window is shown, if anything.
 * @returns The window.
 */
const openTheWindow = (showAfter: Promise<void> = Promise.resolve()): BrowserWindow => {
  const window = new BrowserWindow({
    icon: join(
      app.getAppPath(),
      process.platform === 'win32' ? 'build/icon-win.png' : 'build/icon.png',
    ),
    width: WIDTH,
    height: HEIGHT,
    minWidth: MINIMUM_WIDTH,
    minHeight: MINIMUM_HEIGHT,
    show: false,
    titleBarStyle: IS_MAC ? 'hiddenInset' : 'hidden',
    ...(IS_MAC ? { vibrancy: 'hud' as const } : {}),
    backgroundColor: '#000000',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      devTools: !app.isPackaged,
      preload: join(app.getAppPath(), 'dist-preload/Preload.cjs'),
    },
  });

  if (IS_MAC) {
    window.setBackgroundColor('#00000000');
    theNativeModule().hideTheTitleBarLine?.(window.getNativeWindowHandle());
  }

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (opensOutside(url)) {
      void shell.openExternal(url);
    }

    return { action: 'deny' };
  });

  window.webContents.on('will-navigate', (event, url) => {
    const page = aServerPageFor(url, theServerAddress());

    if (page !== null) {
      event.preventDefault();
      void shell.openExternal(page);

      return;
    }

    if (!staysInTheApplication(url)) {
      event.preventDefault();

      if (opensOutside(url)) {
        void shell.openExternal(url);
      }
    }
  });

  window.once('ready-to-show', () => {
    void showAfter.then(() => {
      if (!window.isDestroyed()) {
        window.show();
      }
    });
  });

  return window;
};

export { openTheWindow };
