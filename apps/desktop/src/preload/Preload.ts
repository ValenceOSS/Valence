import { contextBridge, ipcRenderer } from 'electron';
import type { IpcRendererEvent } from 'electron';
import { markTheDocument } from '@ValenceDesktop/preload/markTheDocument';
import { drawUnreadBadge } from '@ValenceDesktop/preload/drawUnreadBadge';
import { z } from 'zod';
import {
  FOUND_A_VALENCE,
  IS_THIS_A_VALENCE,
  NEARBY_CHANGED,
  WHAT_IS_BEHIND_IT,
  WHAT_IS_IT_CALLED,
  WHAT_IS_NEARBY,
  WHAT_WAS_FOUND,
} from '@ValenceDesktop/main/discoveryChannels';
import { NearbyValenceSchema } from '@ValenceContracts/schemas/NearbyValence';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';
import { JsonValueSchema } from '@ValenceContracts/schemas/JsonValue';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import {
  CAN_REACH_NOW,
  DROP_ONE,
  EVERYTHING_HELD,
  KEEP_ONE,
  PAUSE_ONE,
  REACH_CHANGED,
  WHAT_CHANGED,
} from '@ValenceDesktop/main/heldChannels';
import {
  DROP_LISTENING,
  FETCH_LISTENING,
  HAS_LISTENING,
  LISTENING_PROGRESS,
  STOP_LISTENING,
} from '@ValenceDesktop/main/listeningChannels';
import {
  CHANGE_SERVER,
  NOW_WATCHING,
  FORGET_ONE,
  GO_TO_THE_SERVER,
  READ_EVERYTHING,
  WRITE_ONE,
} from '@ValenceDesktop/main/preferenceChannels';
import {
  FORGET_THIS_LAUNCH,
  READ_THIS_LAUNCH,
  WRITE_THIS_LAUNCH,
} from '@ValenceDesktop/main/launchChannels';
import {
  DOWNLOAD_THE_UPDATE,
  UPDATE_CHANGED,
  WHAT_UPDATE_IS_KNOWN,
} from '@ValenceDesktop/main/updateChannels';
import { DesktopUpdateSchema } from '@ValenceContracts/schemas/DesktopUpdate';
import { keepTheLatest } from '@ValenceDesktop/preload/keepTheLatest';
import {
  WHAT_THIS_COMPUTER_IS_CALLED,
  WHAT_VERSION_THIS_IS,
  IS_IT_A_DEV_BUILD,
} from '@ValenceDesktop/main/aboutChannels';
import { SET_UNREAD_BADGE } from '@ValenceDesktop/main/notificationChannels';
import {
  CLOSE_THE_WINDOW,
  FRAME_CHANGED,
  MAXIMISE_THE_WINDOW,
  MINIMISE_THE_WINDOW,
  SHOW_THE_WINDOW_CONTROLS,
  WHAT_THE_FRAME_IS,
} from '@ValenceDesktop/main/windowChannels';
import { WindowFrameSchema } from '@ValenceContracts/schemas/WindowFrame';
import {
  ADD_ONE_IN_THE_BROWSER,
  ASK_FOR_A_PASSKEY,
  MAKE_A_PASSKEY,
  SIGN_IN_ON_A_PAGE,
} from '@ValenceDesktop/main/passkeyChannels';
import { AskReplySchema } from '@ValenceDesktop/main/AskReply';
import { MakeReplySchema } from '@ValenceDesktop/main/MakeReply';
import { HandBackReplySchema } from '@ValenceDesktop/main/HandBackReply';
import type { PasskeyCreationOptions } from '@ValenceContracts/schemas/PasskeyCreationOptions';
import type { PasskeyRequestOptions } from '@ValenceContracts/schemas/PasskeyRequestOptions';
import { say } from '@ValenceI18n/say';
import { KEEP_THE_SCREEN_ON } from '@ValenceDesktop/main/screenChannels';

const HeldSchema = z.record(z.string(), z.string()).catch({});

const UNANSWERED = {
  kind: 'failed',
  reason: say('desktop.preload.preload.thisAppDidNotAnswerAbout'),
} as const;

const held = HeldSchema.parse(ipcRenderer.sendSync(READ_EVERYTHING));

const heldThisLaunch = HeldSchema.parse(ipcRenderer.sendSync(READ_THIS_LAUNCH));

const alreadyFound = z.array(z.string()).catch([]).parse(ipcRenderer.sendSync(WHAT_WAS_FOUND));

const NearbySchema = z.array(NearbyValenceSchema).catch([]);

const alreadyNearby = NearbySchema.parse(ipcRenderer.sendSync(WHAT_IS_NEARBY));

const theUpdate = keepTheLatest(
  DesktopUpdateSchema.catch({ kind: 'none' }).parse(ipcRenderer.sendSync(WHAT_UPDATE_IS_KNOWN)),
);

ipcRenderer.on(UPDATE_CHANGED, (_event: IpcRendererEvent, said: JsonValue) => {
  const parsed = DesktopUpdateSchema.safeParse(said);

  if (parsed.success) {
    theUpdate.set(parsed.data);
  }
});

const UNFRAMED = { isMaximised: false, isFullScreen: false } as const;

const theFrame = keepTheLatest(
  WindowFrameSchema.catch(UNFRAMED).parse(ipcRenderer.sendSync(WHAT_THE_FRAME_IS)),
);

ipcRenderer.on(FRAME_CHANGED, (_event: IpcRendererEvent, said: JsonValue) => {
  const parsed = WindowFrameSchema.safeParse(said);

  if (parsed.success) {
    theFrame.set(parsed.data);
  }
});

const canReachNow = (): boolean =>
  z.boolean().catch(true).parse(ipcRenderer.sendSync(CAN_REACH_NOW));

const thisVersion = z.string().catch('').parse(ipcRenderer.sendSync(WHAT_VERSION_THIS_IS));

const isThisADevBuild = z.boolean().catch(false).parse(ipcRenderer.sendSync(IS_IT_A_DEV_BUILD));

const computerName = z
  .string()
  .nullable()
  .catch(null)
  .parse(ipcRenderer.sendSync(WHAT_THIS_COMPUTER_IS_CALLED));

markTheDocument(document, process.platform, held['valence.theme']);

document.addEventListener('valence:change-server', () => {
  ipcRenderer.send(CHANGE_SERVER);
});

new MutationObserver(() => {
  ipcRenderer.send(
    SHOW_THE_WINDOW_CONTROLS,
    document.querySelector('html')?.dataset['valenceWatching'] !== 'hidden',
  );
}).observe(document, { subtree: true, attributeFilter: ['data-valence-watching'] });

document.addEventListener('valence:keep-the-screen-on', (event) => {
  ipcRenderer.send(KEEP_THE_SCREEN_ON, event instanceof CustomEvent && event.detail === true);
});

document.addEventListener('valence:now-watching', (event) => {
  ipcRenderer.send(NOW_WATCHING, event instanceof CustomEvent ? event.detail : null);
});

contextBridge.exposeInMainWorld('valence', {
  preferences: {
    held,
    write: (key: string, value: string) => {
      ipcRenderer.send(WRITE_ONE, key, value);
    },
    forget: (key: string) => {
      ipcRenderer.send(FORGET_ONE, key);
    },
  },
  thisLaunch: {
    held: heldThisLaunch,
    write: (key: string, value: string) => {
      ipcRenderer.send(WRITE_THIS_LAUNCH, key, value);
    },
    forget: (key: string) => {
      ipcRenderer.send(FORGET_THIS_LAUNCH, key);
    },
  },
  goToTheServer: () => {
    ipcRenderer.send(GO_TO_THE_SERVER);
  },
  held: {
    all: async (): Promise<JsonValue> =>
      JsonValueSchema.parse(await ipcRenderer.invoke(EVERYTHING_HELD)),
    keep: async (what: JsonValue): Promise<void> => {
      await ipcRenderer.invoke(KEEP_ONE, what);
    },
    drop: async (downloadId: string): Promise<void> => {
      await ipcRenderer.invoke(DROP_ONE, downloadId);
    },
    pause: async (downloadId: string, isPaused: boolean): Promise<void> => {
      await ipcRenderer.invoke(PAUSE_ONE, downloadId, isPaused);
    },
    whenChanged: (listener: (held: JsonValue) => void) => {
      const told = (_event: IpcRendererEvent, held: JsonValue) => {
        listener(JsonValueSchema.parse(held));
      };

      ipcRenderer.on(WHAT_CHANGED, told);

      return () => {
        ipcRenderer.removeListener(WHAT_CHANGED, told);
      };
    },
  },
  listening: {
    fetch: async (from: string, name: string): Promise<JsonValue> =>
      JsonValueSchema.parse(await ipcRenderer.invoke(FETCH_LISTENING, from, name)),
    stop: async (name: string): Promise<void> => {
      await ipcRenderer.invoke(STOP_LISTENING, name);
    },
    drop: async (name: string): Promise<void> => {
      await ipcRenderer.invoke(DROP_LISTENING, name);
    },
    has: async (name: string): Promise<boolean> =>
      z
        .boolean()
        .catch(false)
        .parse(await ipcRenderer.invoke(HAS_LISTENING, name)),
    whenProgress: (listener: (progress: JsonValue) => void) => {
      const told = (_event: IpcRendererEvent, progress: JsonValue) => {
        listener(JsonValueSchema.parse(progress));
      };

      ipcRenderer.on(LISTENING_PROGRESS, told);

      return () => {
        ipcRenderer.removeListener(LISTENING_PROGRESS, told);
      };
    },
  },
  reach: {
    now: canReachNow,
    whenChanged: (listener: (isReachable: boolean) => void) => {
      const told = (_event: IpcRendererEvent, isReachable: JsonValue) => {
        listener(z.boolean().catch(true).parse(isReachable));
      };

      ipcRenderer.on(REACH_CHANGED, told);

      return () => {
        ipcRenderer.removeListener(REACH_CHANGED, told);
      };
    },
  },
  update: {
    now: theUpdate.now,
    whenChanged: theUpdate.whenChanged,
    download: () => {
      ipcRenderer.send(DOWNLOAD_THE_UPDATE);
    },
  },
  about: {
    version: thisVersion,
    isADevBuild: isThisADevBuild,
    computerName,
    commit: __VALENCE_COMMIT__,
    arch: process.arch,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
  },
  frame: {
    now: theFrame.now,
    whenChanged: theFrame.whenChanged,
    minimise: () => {
      ipcRenderer.send(MINIMISE_THE_WINDOW);
    },
    maximise: () => {
      ipcRenderer.send(MAXIMISE_THE_WINDOW);
    },
    close: () => {
      ipcRenderer.send(CLOSE_THE_WINDOW);
    },
  },
  notifications: {
    setBadge: (count: number) => {
      if (process.platform !== 'win32') {
        ipcRenderer.send(SET_UNREAD_BADGE, count, null);

        return;
      }

      void drawUnreadBadge(count).then((picture) => {
        ipcRenderer.send(SET_UNREAD_BADGE, count, picture);
      });
    },
  },
  passkeys: {
    way: process.platform === 'win32' ? 'system' : 'page',
    ask: async (options: PasskeyRequestOptions) =>
      AskReplySchema.catch(UNANSWERED).parse(
        await ipcRenderer.invoke(ASK_FOR_A_PASSKEY, options).catch(() => UNANSWERED),
      ),
    make: async (options: PasskeyCreationOptions) =>
      MakeReplySchema.catch(UNANSWERED).parse(
        await ipcRenderer.invoke(MAKE_A_PASSKEY, options).catch(() => UNANSWERED),
      ),
    signInOnAPage: async (challenge: string, profileId: string | null) =>
      HandBackReplySchema.catch(UNANSWERED).parse(
        await ipcRenderer.invoke(SIGN_IN_ON_A_PAGE, challenge, profileId).catch(() => UNANSWERED),
      ),
    addOneInTheBrowser: () => {
      ipcRenderer.send(ADD_ONE_IN_THE_BROWSER);
    },
  },
  servers: {
    alreadyFound,
    reach: async (address: string): Promise<boolean> =>
      z
        .boolean()
        .catch(false)
        .parse(await ipcRenderer.invoke(IS_THIS_A_VALENCE, address)),
    brandOf: async (
      address: string,
    ): Promise<{ name: string | null; logo: string | null } | null> =>
      z
        .object({ name: z.string().nullable(), logo: z.string().nullable() })
        .nullable()
        .catch(null)
        .parse(await ipcRenderer.invoke(WHAT_IS_IT_CALLED, address)),
    backdropOf: async (address: string): Promise<string | null> =>
      z
        .string()
        .nullable()
        .catch(null)
        .parse(await ipcRenderer.invoke(WHAT_IS_BEHIND_IT, address)),
    whenFound: (listener: (address: string) => void) => {
      const told = (_event: IpcRendererEvent, address: string) => {
        listener(address);
      };

      ipcRenderer.on(FOUND_A_VALENCE, told);

      return () => {
        ipcRenderer.removeListener(FOUND_A_VALENCE, told);
      };
    },
    alreadyNearby,
    whenNearbyChanges: (listener: (nearby: NearbyValence[]) => void) => {
      const told = (_event: IpcRendererEvent, said: JsonValue) => {
        listener(NearbySchema.parse(said));
      };

      ipcRenderer.on(NEARBY_CHANGED, told);

      return () => {
        ipcRenderer.removeListener(NEARBY_CHANGED, told);
      };
    },
  },
});
