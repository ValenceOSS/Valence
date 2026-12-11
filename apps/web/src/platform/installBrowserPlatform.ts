import { theBrowsersKeptAnswers } from '@ValenceScreens/admin/theBrowsersKeptAnswers';
import { detectClientKind } from '@ValenceClient/playback/detectClientKind';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { theBrowserAudio } from '@ValenceScreens/music/theBrowserAudio';
import { theBrowserPreviewAudio } from '@ValenceScreens/music/theBrowserPreviewAudio';
import { theBrowsersListeningAudio } from '@ValenceScreens/listening/theBrowsersListeningAudio';
import { theBrowsersStore } from '@ValenceClient/platform/theBrowsersStore';
import { sessionCookies } from '@ValenceClient/platform/sessionCookies';
import { describeThisBrowser } from '@ValenceWeb/platform/describeThisBrowser';
import { hintsAboutThisBrowser } from '@ValenceWeb/platform/hintsAboutThisBrowser';
import { carryTheDevice } from '@ValenceClient/platform/carryTheDevice';
import { noFilesAreKept } from '@ValenceClient/platform/noFilesAreKept';
import { noListeningFilesAreKept } from '@ValenceClient/platform/noListeningFilesAreKept';
import { thisTabsId } from '@ValenceWeb/platform/thisTabsId';
import { theBrowsersReach } from '@ValenceWeb/platform/theBrowsersReach';
import { openRealtimeSocket } from '@ValenceWeb/realtime/openRealtimeSocket';

/**
 * Tells the application it is running in a browser, which is the first thing that has to happen —
 * before anything reads a preference or says who is watching.
 *
 * A browser answers nothing about notifying locally or badging itself: a tab already has the real
 * mechanism for both, a service worker's own push event and (where a browser offers it) the Badging
 * API, and a second notification fired from the page itself would only ever be a duplicate of one
 * the worker already showed.
 */
const installBrowserPlatform = (): void => {
  installPlatform({
    store: theBrowsersStore(() => window.localStorage),
    thisLaunch: theBrowsersStore(() => sessionCookies(() => document)),
    kept: theBrowsersKeptAnswers(() => window.indexedDB),
    serverAddress: () => null,
    describeThisClient: describeThisBrowser,
    describeThisDevice: hintsAboutThisBrowser,
    thisClientId: thisTabsId,
    thisClientKind: () => detectClientKind(navigator.userAgent),
    canKeepFiles: () => false,
    held: noFilesAreKept(),
    listeningFiles: noListeningFilesAreKept(),
    reachability: theBrowsersReach(),
    openSocket: openRealtimeSocket,
    buildInfo: () => null,
    notifyLocally: () => {},
    setUnreadBadge: () => {},
    musicAudio: theBrowserAudio,
    previewAudio: theBrowserPreviewAudio,
    listeningAudio: theBrowsersListeningAudio,
    passkeys: () => ({ kind: 'in-the-page' }),
  });
  carryTheDevice();
};

export { installBrowserPlatform };
