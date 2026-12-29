import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '@ValenceServer/App';
import { troubleWatch } from '@ValenceServer/sources/troubleWatch';
import { NO_SUBTITLE_FINDER } from '@ValenceServer/subtitles/finding/NO_SUBTITLE_FINDER';
import { createMemoryAuth } from '@ValenceServer/auth/createMemoryAuth';
import { signUpForTest, makeAdministrator } from '@ValenceServer/auth/signUpForTest';
import { createMemoryPermissionService } from '@ValenceServer/auth/createMemoryPermissionService';
import { createMemoryLibraryService } from '@ValenceServer/library/createMemoryLibraryService';
import { createMemoryPlaybackService } from '@ValenceServer/playback/createMemoryPlaybackService';
import { createMemoryProfileService } from '@ValenceServer/profiles/createMemoryProfileService';
import { createPresenceService } from '@ValenceServer/presence/PresenceService';
import { createMemoryBookService } from '@ValenceServer/books/createMemoryBookService';
import { createBookDevices } from '@ValenceServer/books/createBookDevices';
import type { DeviceNotes, HeldSession } from '@ValenceServer/devices/DeviceNotes';
import type { JsonValue } from '@ValenceContracts/schemas/JsonValue';
import type { Reason } from '@ValenceContracts/schemas/PlaybackPlan';
import { createMemoryWatchProgressService } from '@ValenceServer/progress/createMemoryWatchProgressService';
import { createMemoryFavouriteService } from '@ValenceServer/favourites/createMemoryFavouriteService';
import { createMemoryRatingService } from '@ValenceServer/ratings/createMemoryRatingService';
import { createMemorySegmentService } from '@ValenceServer/segments/createMemorySegmentService';
import { createMemorySubtitleService } from '@ValenceServer/subtitles/createMemorySubtitleService';
import { createMemoryMaintenanceService } from '@ValenceServer/maintenance/createMemoryMaintenanceService';
const BASE = 'http://localhost:8420';

const CREDENTIALS = {
  name: 'Marques',
  email: 'marques@valence.local',
  password: 'a-long-enough-password',
};

const LIBRARY = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Movies',
  kind: 'movies' as const,
  path: '/media/movies',
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask' as const,
  coverShape: 'square' as const,
};

const build = (
  waiting: {
    isTranscoderReachable?: () => Promise<boolean>;
    cancelJob?: (jobId: string) => Promise<boolean>;
    controlQueue?: Parameters<typeof createApp>[0]['controlQueue'];
    capabilities?: Parameters<typeof createApp>[0]['capabilities'];
    testHardware?: Parameters<typeof createApp>[0]['testHardware'];
    transcodeDevices?: Parameters<typeof createApp>[0]['transcodeDevices'];
    placeDevices?: Parameters<typeof createApp>[0]['placeDevices'];
    endAccountSession?: Parameters<typeof createApp>[0]['endAccountSession'];
    deviceNotes?: Parameters<typeof createApp>[0]['deviceNotes'];
    closeSignedInSockets?: Parameters<typeof createApp>[0]['closeSignedInSockets'];
    folderReach?: Parameters<typeof createApp>[0]['folderReach'];
  } = {},
) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const presence = createPresenceService();
  const playback = createMemoryPlaybackService();
  const library = createMemoryLibraryService({ libraries: [LIBRARY], media: [] });
  const maintenance = createMemoryMaintenanceService();

  const app = createApp({
    maintenance,
    ...(waiting.isTranscoderReachable === undefined
      ? {}
      : { isTranscoderReachable: waiting.isTranscoderReachable }),
    ...(waiting.cancelJob === undefined ? {} : { cancelJob: waiting.cancelJob }),
    ...(waiting.folderReach === undefined ? {} : { folderReach: waiting.folderReach }),
    ...(waiting.controlQueue === undefined ? {} : { controlQueue: waiting.controlQueue }),
    ...(waiting.capabilities === undefined ? {} : { capabilities: waiting.capabilities }),
    ...(waiting.testHardware === undefined ? {} : { testHardware: waiting.testHardware }),
    ...(waiting.transcodeDevices === undefined
      ? {}
      : { transcodeDevices: waiting.transcodeDevices }),
    ...(waiting.placeDevices === undefined ? {} : { placeDevices: waiting.placeDevices }),
    ...(waiting.endAccountSession === undefined
      ? {}
      : { endAccountSession: waiting.endAccountSession }),
    ...(waiting.deviceNotes === undefined ? {} : { deviceNotes: waiting.deviceNotes }),
    ...(waiting.closeSignedInSockets === undefined
      ? {}
      : { closeSignedInSockets: waiting.closeSignedInSockets }),
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    listUsers: () =>
      Promise.resolve([
        {
          id: 'usr_1',
          name: 'Marques',
          email: CREDENTIALS.email,
          role: 'admin',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ]),
    library,
    playback,
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    profiles: createMemoryProfileService(),
    presence,
  });

  return { app, auth, settings, store, permissions, presence, playback, library, maintenance };
};

const signedIn = (
  app: ReturnType<typeof build>['app'],
  auth: ReturnType<typeof build>['auth'],
): Promise<string> => signUpForTest(app, auth, CREDENTIALS);

/**
 * Signs up and gives that account the Administrator role.
 */
const signedInAsAdmin = async (
  app: ReturnType<typeof build>['app'],
  auth: ReturnType<typeof build>['auth'],
  store: ReturnType<typeof build>['store'],
  permissions: ReturnType<typeof build>['permissions'],
): Promise<string> => {
  const cookie = await signedIn(app, auth);
  const user = store.user[0];

  if (user !== undefined) {
    user.role = 'admin';

    await makeAdministrator(permissions, user.id);
  }

  return cookie;
};

/**
 * Asks for the admin overview with the clock faked, and moves it past how long the overview waits
 * for a service, so a test of one that never answers does not sit out the real wait.
 */
const askedPastThePatience = async (
  app: ReturnType<typeof build>['app'],
  cookie: string,
): Promise<Response> => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  onTestFinished(() => {
    vi.useRealTimers();
  });

  let isAnswered = false;
  const asking = Promise.resolve(
    app.request(`${BASE}/api/admin/overview`, { headers: { cookie, origin: BASE } }),
  ).finally(() => {
    isAnswered = true;
  });

  while (!isAnswered) {
    await vi.advanceTimersByTimeAsync(1_000);
    await new Promise<void>((resolve) => {
      setImmediate(resolve);
    });
  }

  return asking;
};

const heldOn = (id: string, deviceId: string): HeldSession => ({
  id,
  deviceId,
  device: null,
  userAgent: null,
  ipAddress: null,
  createdAt: new Date(Date.UTC(2026, 10, 1)),
  lastActiveAt: null,
  expiresAt: new Date(Date.UTC(2026, 11, 1)),
});

/**
 * The server's notes on an account's sign-ins, holding the ones given.
 */
const notesHolding = (held: HeldSession[]): DeviceNotes => ({
  heldBy: () => Promise.resolve(held),
  note: () => Promise.resolve(),
  noteActive: () => Promise.resolve(),
  renamedBy: () => Promise.resolve(new Map()),
  rename: () => Promise.resolve(),
  end: () => Promise.resolve(),
});

const openOn = (clientId: string, sessionId: string, send: () => void) => ({
  clientId,
  socketId: `socket-${clientId}`,
  accountId: 'account-2',
  profileId: null,
  profileName: 'Lucy',
  deviceLabel: 'Pixel 9',
  sessionId,
  send,
});

describe('administration over HTTP', () => {
  it('tells somebody who is not signed in nothing about the server', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/overview`);

    expect(response.status).toBe(401);
  });

  it('tells an ordinary account nothing either, whatever its interface hides', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/overview`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('will not let an ordinary account change a setting', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ catalogueApiKey: 'a-key' }),
    });

    expect(response.status).toBe(403);
  });

  it('leaves the setting alone when it refuses', async () => {
    const { app, auth, settings } = build();
    const cookie = await signedIn(app, auth);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ catalogueApiKey: 'a-key' }),
    });

    expect((await settings.read()).catalogueApiKey).toBe('');
  });

  it('never hands the catalogue key back to a browser', async () => {
    const { app, auth, settings } = build();

    await settings.write({ catalogueApiKey: 'a-secret' });

    const cookie = await signedIn(app, auth);
    const body = await (
      await app.request(`${BASE}/api/admin/overview`, { headers: { cookie, origin: BASE } })
    ).text();

    expect(body).not.toContain('a-secret');
  });

  it('names a library the media service may not read, so nothing in it plays', async () => {
    const folderReach = vi.fn((folders: readonly string[]) =>
      Promise.resolve(folders.map((folder) => ({ folder, isReadable: false, isWritable: false }))),
    );
    const { app, auth, store, permissions } = build({ folderReach });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const overview = z
      .object({ transcoder: z.object({ unreadableLibraries: z.array(z.unknown()) }) })
      .parse(
        await (
          await app.request(`${BASE}/api/admin/overview`, { headers: { cookie, origin: BASE } })
        ).json(),
      );

    expect(folderReach).toHaveBeenCalledWith(['/media/movies']);
    expect(overview.transcoder.unreadableLibraries).toEqual([
      { name: 'Movies', path: '/media/movies' },
    ]);
  });

  it('asks nothing about a library kept on a linked server, which the media service never reads', async () => {
    const folderReach = vi.fn((folders: readonly string[]) =>
      Promise.resolve(folders.map((folder) => ({ folder, isReadable: true, isWritable: true }))),
    );
    const { app, auth, store, permissions, library } = build({ folderReach });

    vi.spyOn(library, 'list').mockResolvedValue([
      LIBRARY,
      {
        ...LIBRARY,
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Linked films',
        path: 'linked://33333333-3333-4333-8333-333333333333/api/libraries/1',
      },
    ]);

    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/overview`, { headers: { cookie, origin: BASE } });

    expect(folderReach).toHaveBeenCalledWith(['/media/movies']);
  });

  it('names no library where the media service cannot say which it may read', async () => {
    const { app, auth, store, permissions } = build({
      folderReach: () => Promise.reject(new Error('older service')),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const body = await (
      await app.request(`${BASE}/api/admin/overview`, { headers: { cookie, origin: BASE } })
    ).json();

    expect(body).toMatchObject({ transcoder: { unreadableLibraries: [] } });
  });

  it('tells somebody who is not signed in nothing about who is streaming', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/sessions`);

    expect(response.status).toBe(401);
  });

  it('tells an ordinary account nothing about who is streaming either', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/sessions`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('will not let an unauthenticated request stop a session', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/sessions/some-session`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(401);
  });

  it('will not let an ordinary account stop a session', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/sessions/some-session`, {
      method: 'DELETE',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('will not let an unauthenticated request pause a stream', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/sessions/some-session/pause`, {
      method: 'POST',
    });

    expect(response.status).toBe(401);
  });

  it('will not let an ordinary account pause a stream', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/sessions/some-session/pause`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('will not let an unauthenticated request message a viewer', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/sessions/some-session/message`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Tea is ready' }),
    });

    expect(response.status).toBe(401);
  });

  it('will not let an ordinary account message a viewer', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/sessions/some-session/message`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Tea is ready' }),
    });

    expect(response.status).toBe(403);
  });

  it('says whose account each open tab belongs to, so two people are not listed as one', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: 'account-1',
      profileId: null,
      profileName: 'Dan',
      deviceLabel: 'Chromium on macOS',
      send: vi.fn(),
    });

    context.presence.connect({
      clientId: 'tab-2',
      socketId: 'socket-2',
      accountId: 'account-2',
      profileId: null,
      profileName: 'Marques',
      deviceLabel: 'Firefox on Windows',
      send: vi.fn(),
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual([
      expect.objectContaining({ clientId: 'tab-1', accountId: 'account-1', profileName: 'Dan' }),
      expect.objectContaining({
        clientId: 'tab-2',
        accountId: 'account-2',
        profileName: 'Marques',
      }),
    ]);
  });

  it('sends the user agent an open tab arrived with, and nothing where it sent none', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: 'account-1',
      profileId: null,
      profileName: 'Dan',
      deviceLabel: 'Firefox on macOS',
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:131.0) Gecko/20100101 Firefox/131.0',
      send: vi.fn(),
    });
    context.presence.connect({
      clientId: 'tab-2',
      socketId: 'socket-2',
      accountId: 'account-2',
      profileId: null,
      profileName: 'Marques',
      deviceLabel: 'Pixel 9',
      send: vi.fn(),
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions`, {
      headers: { cookie, origin: BASE },
    });

    expect(await response.json()).toStrictEqual([
      expect.objectContaining({
        clientId: 'tab-1',
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:131.0) Gecko/20100101 Firefox/131.0',
      }),
      expect.objectContaining({ clientId: 'tab-2', userAgent: null }),
    ]);
  });

  it('delivers a message to a tab that is open', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );
    const send = vi.fn();

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on Mac',
      send: send,
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/message`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Restarting in five minutes' }),
    });

    expect(response.status).toBe(204);
    expect(send).toHaveBeenCalledWith({ kind: 'message', text: 'Restarting in five minutes' });
  });

  it('signs out every sign-in of the device behind an open tab, and ends what each had open', async () => {
    const endAccountSession = vi.fn(() => Promise.resolve());
    const closeSignedInSockets = vi.fn();
    const context = build({
      endAccountSession,
      deviceNotes: notesHolding([
        heldOn('session-2', 'pixel'),
        heldOn('session-3', 'pixel'),
        heldOn('session-4', 'laptop'),
      ]),
      closeSignedInSockets,
    });
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );
    const clicked = vi.fn();
    const otherTabOnTheDevice = vi.fn();
    const laptop = vi.fn();

    context.presence.connect(openOn('tab-1', 'session-2', clicked));
    context.presence.connect(openOn('tab-2', 'session-3', otherTabOnTheDevice));
    context.presence.connect(openOn('tab-3', 'session-4', laptop));

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(endAccountSession.mock.calls).toStrictEqual([
      ['account-2', 'session-2'],
      ['account-2', 'session-3'],
    ]);
    expect(clicked).toHaveBeenCalledWith(expect.objectContaining({ kind: 'stopped' }));
    expect(otherTabOnTheDevice).toHaveBeenCalledWith(expect.objectContaining({ kind: 'stopped' }));
    expect(laptop).not.toHaveBeenCalled();
    expect(closeSignedInSockets).toHaveBeenCalledWith({ sessionIds: ['session-2', 'session-3'] });
  });

  it('refuses a device that holds no sign-in it could end, such as one on an API key', async () => {
    const endAccountSession = vi.fn(() => Promise.resolve());
    const context = build({ endAccountSession, deviceNotes: notesHolding([]) });
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect(openOn('tab-1', 'api-key-1', vi.fn()));

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(409);
    expect(endAccountSession).not.toHaveBeenCalled();
  });

  it('refuses to sign out the owner’s device for anybody but the owner', async () => {
    const endAccountSession = vi.fn(() => Promise.resolve());
    const context = build({
      endAccountSession,
      deviceNotes: notesHolding([heldOn('session-2', 'pixel')]),
    });
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    await context.settings.write({ ownerAccountId: 'account-2' });
    context.presence.connect(openOn('tab-1', 'session-2', vi.fn()));

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
    expect(endAccountSession).not.toHaveBeenCalled();
  });

  it('says a tab that is not open cannot be signed out', async () => {
    const endAccountSession = vi.fn(() => Promise.resolve());
    const context = build({ endAccountSession });
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-9/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(404);
    expect(endAccountSession).not.toHaveBeenCalled();
  });

  it('refuses to sign out a guest, who holds no sign-in to end', async () => {
    const endAccountSession = vi.fn(() => Promise.resolve());
    const context = build({ endAccountSession });
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on Mac',
      send: vi.fn(),
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(409);
    expect(endAccountSession).not.toHaveBeenCalled();
  });

  it('tells somebody without the right to sign devices out nothing about which tabs are open', async () => {
    const endAccountSession = vi.fn(() => Promise.resolve());
    const context = build({ endAccountSession });
    const cookie = await signedIn(context.app, context.auth);

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-9/sign-out`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
    expect(endAccountSession).not.toHaveBeenCalled();
  });

  it('names the device an admin stopped, so it stops counting as a viewer', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );
    const stop = vi.spyOn(context.playback, 'stop');

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on Mac',
      send: vi.fn(),
    });
    context.presence.startPlayback('tab-1', {
      mediaId: 'media-1',
      mediaTitle: 'Arrival',
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: 'transcode',
      reuse: 'none',
      transcoderSessionId: 'ses-1',
      plan: {
        mediaId: 'media-1',
        container: { kind: 'passthrough', reason: REASON },
        video: { kind: 'passthrough', reason: REASON },
        audio: { kind: 'passthrough', streamIndex: 1, reason: REASON },
        subtitles: { kind: 'none', reason: REASON },
      },
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1`, {
      method: 'DELETE',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(stop).toHaveBeenCalledWith('ses-1', 'tab-1');
  });

  it('leaves the session exactly as it found it', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on Mac',
      send: vi.fn(),
    });
    context.presence.startPlayback('tab-1', {
      mediaId: 'media-1',
      mediaTitle: 'Arrival',
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: 'direct',
      reuse: null,
      transcoderSessionId: null,
      plan: {
        mediaId: 'media-1',
        container: { kind: 'passthrough', reason: REASON },
        video: { kind: 'passthrough', reason: REASON },
        audio: { kind: 'passthrough', streamIndex: 1, reason: REASON },
        subtitles: { kind: 'none', reason: REASON },
      },
    });

    await context.app.request(`${BASE}/api/admin/sessions/tab-1/message`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Tea is ready' }),
    });

    expect(context.presence.list()).toMatchObject([
      { playback: { isPlaying: true, pausedByAdmin: false } },
    ]);
  });

  it('says nothing is there for a tab that has just closed', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/sessions/gone/message`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Tea is ready' }),
    });

    expect(response.status).toBe(404);
  });

  it('refuses an empty message rather than showing a banner saying nothing', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on Mac',
      send: vi.fn(),
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/message`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });

    expect(response.status).toBe(400);
  });

  it('refuses a message longer than the banner can hold', async () => {
    const context = build();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    context.presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on Mac',
      send: vi.fn(),
    });

    const response = await context.app.request(`${BASE}/api/admin/sessions/tab-1/message`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'a'.repeat(500) }),
    });

    expect(response.status).toBe(400);
  });

  it('will not let an unauthenticated request resume a stream', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/sessions/some-session/resume`, {
      method: 'POST',
    });

    expect(response.status).toBe(401);
  });

  it('will not let an ordinary account resume a stream', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/sessions/some-session/resume`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('tells somebody who is not signed in nothing about the jobs it can run', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/jobs/definitions`);

    expect(response.status).toBe(401);
  });

  it('will not let an ordinary account list runnable jobs', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/jobs/definitions`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('will not let an unauthenticated request start a job', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/jobs/library.scan/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });

    expect(response.status).toBe(401);
  });

  it('stops a job somebody asked to stop', async () => {
    const cancelJob = vi.fn(() => Promise.resolve(true));
    const { app, auth, store, permissions } = build({ cancelJob });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/running/job-1/cancel`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(202);
    expect(cancelJob).toHaveBeenCalledWith('job-1');
  });

  it('stops what the job had already asked the media service to render, at once', async () => {
    const stopJob = vi.fn(() => Promise.resolve(2));
    const { app, auth, store, permissions } = build({
      cancelJob: () => Promise.resolve(true),
      controlQueue: {
        setConcurrency: () => Promise.resolve(),
        pause: () => Promise.resolve(),
        resume: () => Promise.resolve(),
        runNow: () => Promise.resolve(true),
        stopJob,
      },
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/running/job-1/cancel`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(202);
    expect(stopJob).toHaveBeenCalledWith('job-1');
  });

  it('still stops the job when the media service cannot be reached', async () => {
    const { app, auth, store, permissions } = build({
      cancelJob: () => Promise.resolve(true),
      controlQueue: {
        setConcurrency: () => Promise.resolve(),
        pause: () => Promise.resolve(),
        resume: () => Promise.resolve(),
        runNow: () => Promise.resolve(true),
        stopJob: () => Promise.reject(new Error('connection refused')),
      },
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/running/job-1/cancel`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(202);
  });

  it('says so when there is nothing running under that id', async () => {
    const { app, auth, store, permissions } = build({ cancelJob: () => Promise.resolve(false) });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/running/job-1/cancel`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(404);
  });

  it('will not let an ordinary account stop a job', async () => {
    const cancelJob = vi.fn(() => Promise.resolve(true));
    const { app, auth } = build({ cancelJob });
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/jobs/running/job-1/cancel`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
    expect(cancelJob).not.toHaveBeenCalled();
  });

  describe('the work queue', () => {
    const control = () => ({
      setConcurrency: vi.fn(() => Promise.resolve()),
      pause: vi.fn(() => Promise.resolve()),
      resume: vi.fn(() => Promise.resolve()),
      runNow: vi.fn(() => Promise.resolve(true)),
      stopJob: vi.fn(() => Promise.resolve(0)),
    });

    it('changes how many run at once', async () => {
      const controlQueue = control();
      const { app, auth, store, permissions } = build({ controlQueue });
      const cookie = await signedInAsAdmin(app, auth, store, permissions);

      const response = await app.request(`${BASE}/api/admin/jobs/queue/concurrency`, {
        method: 'POST',
        headers: { cookie, origin: BASE, 'content-type': 'application/json' },
        body: JSON.stringify({ concurrency: 4 }),
      });

      expect(response.status).toBe(200);
      expect(controlQueue.setConcurrency).toHaveBeenCalledWith(4);
    });

    it('will not run none at once, or more than sixty-four', async () => {
      const controlQueue = control();
      const { app, auth, store, permissions } = build({ controlQueue });
      const cookie = await signedInAsAdmin(app, auth, store, permissions);

      for (const concurrency of [0, 65]) {
        const response = await app.request(`${BASE}/api/admin/jobs/queue/concurrency`, {
          method: 'POST',
          headers: { cookie, origin: BASE, 'content-type': 'application/json' },
          body: JSON.stringify({ concurrency }),
        });

        expect(response.status).toBe(400);
      }

      expect(controlQueue.setConcurrency).not.toHaveBeenCalled();
    });

    it('holds waiting jobs back, and lets them go again', async () => {
      const controlQueue = control();
      const { app, auth, store, permissions } = build({ controlQueue });
      const cookie = await signedInAsAdmin(app, auth, store, permissions);
      const post = (path: string) =>
        app.request(`${BASE}/api/admin/jobs/queue/${path}`, {
          method: 'POST',
          headers: { cookie, origin: BASE },
        });

      expect((await post('pause')).status).toBe(200);
      expect((await post('resume')).status).toBe(200);
      expect(controlQueue.pause).toHaveBeenCalledOnce();
      expect(controlQueue.resume).toHaveBeenCalledOnce();
    });

    it('starts one waiting job now, and says so when none is waiting', async () => {
      const controlQueue = control();
      const { app, auth, store, permissions } = build({ controlQueue });
      const cookie = await signedInAsAdmin(app, auth, store, permissions);
      const run = () =>
        app.request(`${BASE}/api/admin/jobs/queue/jobs/7/run-now`, {
          method: 'POST',
          headers: { cookie, origin: BASE },
        });

      expect((await run()).status).toBe(202);
      expect(controlQueue.runNow).toHaveBeenCalledWith(7);

      controlQueue.runNow.mockResolvedValueOnce(false);

      expect((await run()).status).toBe(404);
    });

    it('says the media service could not be reached where it cannot', async () => {
      const controlQueue = { ...control(), pause: () => Promise.reject(new Error('down')) };
      const { app, auth, store, permissions } = build({ controlQueue });
      const cookie = await signedInAsAdmin(app, auth, store, permissions);

      const response = await app.request(`${BASE}/api/admin/jobs/queue/pause`, {
        method: 'POST',
        headers: { cookie, origin: BASE },
      });

      expect(response.status).toBe(502);
    });

    it('will not let an ordinary account touch the queue', async () => {
      const controlQueue = control();
      const { app, auth } = build({ controlQueue });
      const cookie = await signedIn(app, auth);

      const response = await app.request(`${BASE}/api/admin/jobs/queue/pause`, {
        method: 'POST',
        headers: { cookie, origin: BASE },
      });

      expect(response.status).toBe(403);
      expect(controlQueue.pause).not.toHaveBeenCalled();
    });
  });

  it('queues a server-wide job asked for by hand, which needs no library', async () => {
    const { app, auth, store, permissions, maintenance } = build();
    const queued = vi.spyOn(maintenance, 'run');
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    for (const kind of ['server.checkTranscoder', 'server.checkDiskSpace']) {
      const response = await app.request(`${BASE}/api/admin/jobs/${kind}/run`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, origin: BASE },
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(202);
      expect(queued).toHaveBeenCalledWith(kind);
    }
  });

  it('will not run a job kind it does not know', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/not-a-real-kind/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });

    expect(response.status).toBe(404);
  });

  it('will not run a job against a library that does not exist', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.scan/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: '00000000-0000-0000-0000-000000000000' }),
    });

    expect(response.status).toBe(404);
  });

  it('lists every job an admin can start, with reset and rebuild among them', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/definitions`, {
      headers: { cookie, origin: BASE },
    });
    const body = z
      .object({ definitions: z.array(z.object({ kind: z.string() })) })
      .parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.definitions.map((definition) => definition.kind)).toEqual(
      expect.arrayContaining([
        'library.scan',
        'library.regeneratePreviews',
        'library.regenerateTrickplay',
        'library.detectSegments',
        'library.reset',
        'library.clearParts',
        'server.cleanupImageCache',
        'server.cleanupSessions',
        'server.checkCatalogueConnectivity',
      ]),
    );
  });

  it('will not run a library-scoped job when no library was given', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.scan/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(404);
  });

  it('starts a scan for a library an admin picks', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.scan/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });
    const body = z.object({ jobId: z.string(), state: z.string() }).parse(await response.json());

    expect(response.status).toBe(202);
    expect(body.state).toBe('queued');
  });

  it('runs reset and rebuild through the same generic route', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.reset/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });

    expect(response.status).toBe(202);
  });

  it('clears the parts of a library an admin picks', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.clearParts/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id, parts: ['descriptions', 'artwork'] }),
    });

    expect(response.status).toBe(202);
  });

  it('will not clear parts of a library without being told which', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.clearParts/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });

    expect(response.status).toBe(400);
  });

  it('will not clear a part that does not exist', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.clearParts/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id, parts: ['everything'] }),
    });

    expect(response.status).toBe(400);
  });

  it('clears nothing from a library that has none of the parts asked for', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.clearParts/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id, parts: ['lyrics'] }),
    });

    expect(response.status).toBe(404);
  });

  it('starts thumbnail regeneration for a library an admin picks', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.regenerateTrickplay/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });

    expect(response.status).toBe(202);
  });

  it('starts intro and outro detection for a library an admin picks', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.detectSegments/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ libraryId: LIBRARY.id }),
    });

    expect(response.status).toBe(202);
  });

  it('starts an image cache cleanup with no library at all', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/server.cleanupImageCache/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(202);
  });

  it('starts a session cleanup with no library at all', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/server.cleanupSessions/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(202);
  });

  it('starts a catalogue connectivity check with no library at all', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(
      `${BASE}/api/admin/jobs/server.checkCatalogueConnectivity/run`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, origin: BASE },
        body: JSON.stringify({}),
      },
    );

    expect(response.status).toBe(202);
  });

  it('tells somebody who is not signed in nothing about job schedules', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/jobs/schedules`);

    expect(response.status).toBe(401);
  });

  it('will not let an ordinary account list job schedules', async () => {
    const { app, auth } = build();
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/jobs/schedules`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('lists every job with no triggers until one is added', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/schedules`, {
      headers: { cookie, origin: BASE },
    });
    const body = z
      .object({
        schedules: z.array(z.object({ kind: z.string(), triggers: z.array(z.unknown()) })),
      })
      .parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.schedules.length).toBeGreaterThan(0);
    expect(body.schedules.every((entry) => entry.triggers.length === 0)).toBe(true);
  });

  it('will not let an unauthenticated request add a trigger', async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/admin/jobs/library.scan/triggers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ trigger: { kind: 'startup' } }),
    });

    expect(response.status).toBe(401);
  });

  it('will not add a trigger to a job kind it does not know', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/not-a-real-kind/triggers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ trigger: { kind: 'startup' } }),
    });

    expect(response.status).toBe(404);
  });

  it('rejects a trigger cron could not express', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/jobs/library.scan/triggers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ trigger: { kind: 'everyMinutes', minutes: 90 } }),
    });

    expect(response.status).toBe(400);
  });

  it('adds a trigger and reflects it back from the list', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const added = await app.request(`${BASE}/api/admin/jobs/library.scan/triggers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ trigger: { kind: 'daily', hour: 3, minute: 0 } }),
    });

    expect(added.status).toBe(201);

    const list = await app.request(`${BASE}/api/admin/jobs/schedules`, {
      headers: { cookie, origin: BASE },
    });
    const body = z
      .object({
        schedules: z.array(
          z.object({
            kind: z.string(),
            triggers: z.array(z.object({ id: z.string(), trigger: z.unknown() })),
          }),
        ),
      })
      .parse(await list.json());

    expect(
      body.schedules.find((entry) => entry.kind === 'library.scan')?.triggers.map((t) => t.trigger),
    ).toEqual([{ kind: 'daily', hour: 3, minute: 0 }]);
  });

  it('keeps several triggers on one job rather than replacing the last', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    for (const trigger of [{ kind: 'daily', hour: 3, minute: 0 }, { kind: 'startup' }]) {
      await app.request(`${BASE}/api/admin/jobs/library.scan/triggers`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, origin: BASE },
        body: JSON.stringify({ trigger }),
      });
    }

    const list = await app.request(`${BASE}/api/admin/jobs/schedules`, {
      headers: { cookie, origin: BASE },
    });
    const body = z
      .object({
        schedules: z.array(
          z.object({
            kind: z.string(),
            triggers: z.array(
              z.object({ id: z.string(), trigger: z.object({ kind: z.string() }) }),
            ),
          }),
        ),
      })
      .parse(await list.json());

    expect(
      body.schedules
        .find((entry) => entry.kind === 'library.scan')
        ?.triggers.map((t) => t.trigger.kind),
    ).toEqual(['daily', 'startup']);
  });

  it('removes a trigger by its id', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const added = await app.request(`${BASE}/api/admin/jobs/server.cleanupSessions/triggers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ trigger: { kind: 'everyHours', hours: 6 } }),
    });
    const { id } = z.object({ id: z.string() }).parse(await added.json());

    const removed = await app.request(
      `${BASE}/api/admin/jobs/server.cleanupSessions/triggers/${id}`,
      { method: 'DELETE', headers: { cookie, origin: BASE } },
    );

    expect(removed.status).toBe(204);

    const list = await app.request(`${BASE}/api/admin/jobs/schedules`, {
      headers: { cookie, origin: BASE },
    });
    const body = z
      .object({
        schedules: z.array(z.object({ kind: z.string(), triggers: z.array(z.unknown()) })),
      })
      .parse(await list.json());

    expect(
      body.schedules.find((entry) => entry.kind === 'server.cleanupSessions')?.triggers,
    ).toEqual([]);
  });

  it('reports no such trigger when removing one that was never there', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(
      `${BASE}/api/admin/jobs/library.scan/triggers/never-existed`,
      { method: 'DELETE', headers: { cookie, origin: BASE } },
    );

    expect(response.status).toBe(404);
  });
});

describe('an admin page while the media service is not answering', () => {
  it('still draws, rather than waiting for ever on a service that never replies', async () => {
    const { app, auth, store, permissions } = build({
      isTranscoderReachable: () => new Promise<boolean>(() => undefined),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await askedPastThePatience(app, cookie);

    expect(response.status).toBe(200);
  }, 20_000);

  it('says which tone mapper the machine picked, and what the card proved', async () => {
    const { app, auth, store, permissions } = build({
      capabilities: () =>
        Promise.resolve({
          ffmpegVersion: '8.1.2-Flux',
          hardwareAccels: ['vaapi'],
          toneMapping: 'libplacebo' as const,
          hardwareToneMaps: ['tonemap_vaapi'],
        }),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const body = await (
      await app.request(`${BASE}/api/admin/overview`, { headers: { cookie, origin: BASE } })
    ).json();

    expect(body).toMatchObject({
      transcoder: { toneMapping: 'libplacebo', hardwareToneMaps: ['tonemap_vaapi'] },
    });
  }, 20_000);

  it('never reports a tone mapper on a machine that could not be asked', async () => {
    const { app, auth, store, permissions } = build({
      isTranscoderReachable: () => new Promise<boolean>(() => undefined),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const body = await (await askedPastThePatience(app, cookie)).json();

    expect(body).toMatchObject({
      transcoder: { toneMapping: 'unavailable', hardwareToneMaps: [] },
    });
  }, 20_000);

  it('reports the media service as unreachable rather than guessing it is fine', async () => {
    const { app, auth, store, permissions } = build({
      isTranscoderReachable: () => new Promise<boolean>(() => undefined),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const body = await (await askedPastThePatience(app, cookie)).json();

    expect(body).toMatchObject({ transcoder: { isReachable: false } });
  }, 20_000);
});

const REASON: Reason = {
  code: 'ClientSupportsSource',
  detail: verbatimMessage('Client declares support'),
};

describe('watching and steering what is being watched', () => {
  const watching = (presence: ReturnType<typeof build>['presence'], clientId = 'tab-1') => {
    presence.connect({
      clientId,
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on macOS',
      send: () => {},
    });
    presence.startPlayback(clientId, {
      mediaId: 'media-1',
      mediaTitle: 'Arrival',
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: 'direct',
      reuse: null,
      transcoderSessionId: null,
      plan: {
        mediaId: 'media-1',
        container: { kind: 'passthrough', reason: REASON },
        video: { kind: 'passthrough', reason: REASON },
        audio: { kind: 'passthrough', streamIndex: 1, reason: REASON },
        subtitles: { kind: 'none', reason: REASON },
      },
    });
  };

  it('lists who is watching what', async () => {
    const { app, auth, store, permissions, presence } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    watching(presence);

    const response = await app.request(`${BASE}/api/admin/sessions`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject([{ clientId: 'tab-1' }]);
  });

  it('pauses somebody else’s stream', async () => {
    const { app, auth, store, permissions, presence } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    watching(presence);

    const response = await app.request(`${BASE}/api/admin/sessions/tab-1/pause`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(presence.list()[0]?.playback).toMatchObject({ pausedByAdmin: true });
  });

  it('has nothing to pause in a tab that is not open', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/sessions/nobody/pause`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(404);
  });

  it('refuses to pause a tab that is not watching anything', async () => {
    const { app, auth, store, permissions, presence } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    presence.connect({
      clientId: 'tab-1',
      socketId: 'socket-1',
      accountId: null,
      profileId: null,
      profileName: null,
      deviceLabel: 'Chrome on macOS',
      send: () => {},
    });

    const response = await app.request(`${BASE}/api/admin/sessions/tab-1/pause`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(409);
  });

  it('lets a paused stream go again', async () => {
    const { app, auth, store, permissions, presence } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    watching(presence);
    presence.pause('tab-1', 'paused');

    const response = await app.request(`${BASE}/api/admin/sessions/tab-1/resume`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(presence.list()[0]?.playback).toMatchObject({ pausedByAdmin: false });
  });

  it('has nothing to resume in a tab that is not open', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/sessions/nobody/resume`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(404);
  });

  it('stops somebody else’s stream', async () => {
    const { app, auth, store, permissions, presence } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    watching(presence);

    const response = await app.request(`${BASE}/api/admin/sessions/tab-1`, {
      method: 'DELETE',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(presence.list()[0]?.playback).toBeNull();
  });

  it('has nothing to stop in a tab that is not open', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/sessions/nobody`, {
      method: 'DELETE',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(404);
  });
});

describe('books in the active sessions', () => {
  const BOOK_ID = '00000000-0000-4000-8000-0000000000b1';
  const CHAPTER_ID = '00000000-0000-4000-8000-0000000000c1';

  const withBooks = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const presence = createPresenceService();
    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({ libraries: [LIBRARY], media: [] }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      presence,
      books: createMemoryBookService({
        books: [
          {
            id: BOOK_ID,
            libraryId: 'library-1',
            title: 'Dune',
            layout: 'audio',
            direction: 'leftToRight',
            year: 1965,
            overview: null,
            genres: null,
            authors: ['Frank Herbert'],
            rating: null,
            hasCover: true,
            chapterCount: 1,
            addedAt: '2026-09-18T00:00:00.000Z',
            updatedAt: '2026-09-18T00:00:00.000Z',
          },
        ],
        chapters: [],
      }),
      bookDevices: createBookDevices({ presence }),
    });

    return { app, auth, store, permissions, presence };
  };

  it('shows who is listening to an audiobook and who is reading, and stops the audiobook', async () => {
    const { app, auth, store, permissions, presence } = withBooks();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);
    const accountId = store.user[0]?.id ?? null;
    const sent = vi.fn();

    presence.connect({
      clientId: 'phone',
      socketId: 'socket-1',
      accountId,
      profileId: null,
      profileName: 'Marques',
      deviceLabel: 'iPhone',
      send: sent,
    });
    presence.connect({
      clientId: 'tablet',
      socketId: 'socket-2',
      accountId,
      profileId: null,
      profileName: 'Marques',
      deviceLabel: 'iPad',
      send: vi.fn(),
    });

    const heard = await app.request(`${BASE}/api/books/now-listening`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({
        clientId: 'phone',
        nowListening: {
          bookId: BOOK_ID,
          chapterId: CHAPTER_ID,
          positionSeconds: 600,
          durationSeconds: 3600,
          isPlaying: true,
          reportedAtMs: 1,
        },
      }),
    });
    const read = await app.request(`${BASE}/api/books/now-reading`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({
        clientId: 'tablet',
        nowReading: { bookId: BOOK_ID, fraction: 0.25, pageNumber: null, reportedAtMs: 1 },
      }),
    });

    expect(heard.status).toBe(200);
    expect(read.status).toBe(200);

    const listed = await app.request(`${BASE}/api/admin/sessions`, {
      headers: { cookie, origin: BASE },
    });

    expect(await listed.json()).toMatchObject([
      {
        clientId: 'phone',
        bookListening: {
          bookId: BOOK_ID,
          title: 'Dune',
          authors: ['Frank Herbert'],
          isPlaying: true,
        },
        reading: null,
      },
      { clientId: 'tablet', bookListening: null, reading: { title: 'Dune', fraction: 0.25 } },
    ]);

    const stopped = await app.request(`${BASE}/api/admin/sessions/phone`, {
      method: 'DELETE',
      headers: { cookie, origin: BASE },
    });

    expect(stopped.status).toBe(204);
    expect(sent).toHaveBeenCalledWith({ kind: 'book', command: 'stop' });
  });

  it('will not hear about a device that is not the person’s own', async () => {
    const { app, auth, store, permissions } = withBooks();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/books/now-reading`, {
      method: 'POST',
      headers: { cookie, origin: BASE, 'content-type': 'application/json' },
      body: JSON.stringify({
        clientId: 'not-open',
        nowReading: { bookId: BOOK_ID, fraction: 0.25, pageNumber: null, reportedAtMs: 1 },
      }),
    });

    expect(response.status).toBe(404);
  });
});

describe('what the media service says about itself', () => {
  const withMonitor = (monitor?: () => Promise<JsonValue>) => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({ libraries: [LIBRARY], media: [] }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      ...(monitor === undefined ? {} : { monitor }),
    });

    return { app, auth, store, permissions };
  };

  it('passes on the reading it was given', async () => {
    const context = withMonitor(() => Promise.resolve({ sessions: 2 }));
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/monitor`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sessions: 2 });
  });

  it('says the media service did not answer, rather than answering with nothing', async () => {
    const context = withMonitor(() => Promise.reject(new Error('unreachable')));
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/monitor`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(503);
  });

  it('says the same on a server with no media service behind it at all', async () => {
    const context = withMonitor();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/monitor`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(503);
  });
});

describe('searching the catalogue from the admin page', () => {
  it('passes what the catalogue offered straight through', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({ libraries: [LIBRARY], media: [] }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      searchCatalogue: (query, kind) =>
        Promise.resolve([
          {
            externalId: '329',
            kind,
            title: query,
            year: 2016,
            overview: null,
            posterUrl: null,
          },
        ]),
    });

    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(
      `${BASE}/api/admin/catalogue/search?query=Arrival&kind=movie`,
      { headers: { cookie, origin: BASE } },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ matches: [{ title: 'Arrival', kind: 'movie' }] });
  });

  it('offers nothing on a server with no catalogue behind it', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(
      `${BASE}/api/admin/catalogue/search?query=Arrival&kind=movie`,
      { headers: { cookie, origin: BASE } },
    );

    expect(await response.json()).toEqual({ matches: [] });
  });

  it('says why it found nothing where the catalogue was failing', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({ libraries: [LIBRARY], media: [] }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      searchCatalogue: () => {
        troubleWatch.report({ source: 'TMDB', reason: 'rateLimited' });

        return Promise.resolve([]);
      },
    });

    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(
      `${BASE}/api/admin/catalogue/search?query=Arrival&kind=movie`,
      { headers: { cookie, origin: BASE } },
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: 'TMDB is limiting how often Valence can ask. Try again in a minute.',
      code: 'error.sources.sourceIsLimitingHowOften',
      values: { source: 'TMDB' },
    });
  });
});

describe('searching the subtitle sites', () => {
  it('says why it found nothing where a site was failing', async () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({ libraries: [LIBRARY], media: [] }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      subtitleFinder: {
        ...NO_SUBTITLE_FINDER,
        search: () => {
          troubleWatch.report({ source: 'OpenSubtitles', reason: 'keyRefused' });

          return Promise.resolve({ subtitles: [], isSetUp: true });
        },
      },
    });

    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(
      `${BASE}/api/media/00000000-0000-4000-8000-000000000001/subtitles/found?language=en`,
      { headers: { cookie, origin: BASE } },
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      code: 'error.sources.sourceDidNotAcceptTheKey',
      values: { source: 'OpenSubtitles' },
    });
  });
});

describe('what the caches are holding', () => {
  const COUNT = { count: 3, bytes: 4096, atMs: 1 };

  const withStorage = (
    measureStorage?: () => Promise<{
      cache: {
        previews: typeof COUNT;
        trickplay: typeof COUNT;
        sessions: typeof COUNT;
        atMs: number;
      } | null;
      artwork: { count: number; bytes: number; atMs: number } | null;
      bookPages?: { count: number; bytes: number; atMs: number } | null;
      libraryBytes: number;
    }>,
  ) => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    const app = createApp({
      auth,
      settings,
      permissions,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService({ libraries: [LIBRARY], media: [] }),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      ...(measureStorage === undefined ? {} : { measureStorage }),
    });

    return { app, auth, store, permissions };
  };

  it('counts what is held, when the server can measure it', async () => {
    const context = withStorage(() =>
      Promise.resolve({
        cache: { previews: COUNT, trickplay: COUNT, sessions: COUNT, atMs: 1 },
        artwork: { count: 10, bytes: 2048, atMs: 1 },
        libraryBytes: 1024,
      }),
    );
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/storage/measure`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ libraryBytes: 1024, artwork: { count: 10 } });
  });

  it('answers with nothing measured rather than failing, on a server that cannot', async () => {
    const context = withStorage();
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/storage/measure`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      cache: null,
      artwork: null,
      bookPages: null,
      libraryBytes: 0,
    });
  });

  it('counts the pages of books kept beside the artwork on their own', async () => {
    const context = withStorage(() =>
      Promise.resolve({
        cache: null,
        artwork: { count: 10, bytes: 2048, atMs: 1 },
        bookPages: { count: 300, bytes: 90_000, atMs: 1 },
        libraryBytes: 1024,
      }),
    );
    const cookie = await signedInAsAdmin(
      context.app,
      context.auth,
      context.store,
      context.permissions,
    );

    const response = await context.app.request(`${BASE}/api/admin/storage/measure`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(await response.json()).toMatchObject({ bookPages: { count: 300, bytes: 90_000 } });
  });

  it('will not let an ordinary account ask', async () => {
    const context = withStorage();
    const cookie = await signedIn(context.app, context.auth);

    const response = await context.app.request(`${BASE}/api/admin/storage/measure`, {
      method: 'POST',
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });
});

describe('changing one setting without disturbing the others', () => {
  it('saves the addresses sign-ins are accepted from, each as the origin a browser sends', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({
        trustedOrigins: [BASE, 'http://192.168.1.40:8420/', 'http://192.168.1.40:8420/home'],
      }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      trustedOrigins: [BASE, 'http://192.168.1.40:8420'],
      configuredOrigins: [],
    });
    expect((await settings.read()).trustedOrigins).toEqual([BASE, 'http://192.168.1.40:8420']);
  });

  it('answers a page on an address once it is saved, without a restart', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);
    const preflight = () =>
      app.request(`${BASE}/api/profiles/everyone`, {
        method: 'OPTIONS',
        headers: { origin: 'http://192.168.1.40:8420', 'access-control-request-method': 'GET' },
      });

    expect((await preflight()).headers.get('access-control-allow-origin')).toBeNull();

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ trustedOrigins: [BASE, 'http://192.168.1.40:8420'] }),
    });

    expect((await preflight()).headers.get('access-control-allow-origin')).toBe(
      'http://192.168.1.40:8420',
    );
  });

  it('refuses an address that is not on the web, and keeps the ones saved', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);
    const before = (await settings.read()).trustedOrigins;

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ trustedOrigins: [BASE, 'valence.local'] }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.admin.everyAddressMustBeAWebAddress',
    });
    expect((await settings.read()).trustedOrigins).toEqual(before);
  });

  it('refuses a MusicBrainz server that cannot be reached, and keeps musicbrainz.org', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ musicBrainz: { address: 'http://127.0.0.1:1', fallsBack: true } }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: 'error.admin.thatMusicBrainzServerCannotBeReached',
    });
    expect((await settings.read()).musicBrainz.address).toBe('');
  });

  it('changes whether musicbrainz.org is asked, without checking a server already saved again', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await settings.write({ musicBrainz: { address: 'http://127.0.0.1:1', fallsBack: true } });

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ musicBrainz: { address: 'http://127.0.0.1:1', fallsBack: false } }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      musicBrainz: { address: 'http://127.0.0.1:1', fallsBack: false },
    });
  });

  it('goes back to musicbrainz.org without asking anything', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await settings.write({ musicBrainz: { address: 'http://127.0.0.1:1', fallsBack: true } });

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ musicBrainz: { address: '', fallsBack: true } }),
    });

    expect(response.status).toBe(200);
    expect((await settings.read()).musicBrainz).toEqual({ address: '', fallsBack: true });
  });

  it('refuses a MusicBrainz server address that is not a web address', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ musicBrainz: { address: 'mb.local:5000', fallsBack: true } }),
    });

    expect(response.status).toBe(400);
  });

  it('changes the preview preset, and remakes the previews of every library at it', async () => {
    const { app, auth, store, permissions, settings, library } = build();
    const remake = vi.spyOn(library, 'remakePreviews');
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ previewQuality: 'low' }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ previewQuality: 'low' });
    expect((await settings.read()).previewQuality).toBe('low');
    expect(remake).toHaveBeenCalledWith(LIBRARY.id);
  });

  it('turns fast thumbnails on without redrawing the thumbnails already made', async () => {
    const { app, auth, store, permissions, settings, library } = build();
    const redraw = vi.spyOn(library, 'regenerateTrickplay');
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    expect((await settings.read()).usesKeyframeThumbnails).toBe(false);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ usesKeyframeThumbnails: true }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ usesKeyframeThumbnails: true });
    expect((await settings.read()).usesKeyframeThumbnails).toBe(true);
    expect(redraw).not.toHaveBeenCalled();

    const overview = await app.request(`${BASE}/api/admin/overview`, {
      headers: { cookie, origin: BASE },
    });

    await expect(overview.json()).resolves.toMatchObject({
      settings: { usesKeyframeThumbnails: true },
    });
  });

  it('remakes nothing when the preset is set to what it already was', async () => {
    const { app, auth, store, permissions, library } = build();
    const remake = vi.spyOn(library, 'remakePreviews');
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ previewQuality: 'high' }),
    });

    expect(remake).not.toHaveBeenCalled();
  });

  it('reads every certificate again when the region changes, rather than rescanning', async () => {
    const { app, auth, store, permissions, settings, maintenance } = build();
    const again = vi.spyOn(maintenance, 'run');
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ certificationRegion: 'de' }),
    });

    expect(response.status).toBe(200);
    expect((await settings.read()).certificationRegion).toBe('DE');
    expect(again).toHaveBeenCalledWith('library.readCertificatesAgain');
  });

  it('reads nothing again when the region is set to what it already was', async () => {
    const { app, auth, store, permissions, maintenance } = build();
    const again = vi.spyOn(maintenance, 'run');
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ certificationRegion: 'GB' }),
    });

    expect(again).not.toHaveBeenCalled();
  });

  it('refuses a region that is not a country', async () => {
    const { app, auth, store, permissions } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ certificationRegion: 'GBR' }),
    });

    expect(response.status).toBe(400);
  });

  it('refuses a preview preset that does not exist', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ previewQuality: 'ultra' }),
    });

    expect(response.status).toBe(400);
    expect((await settings.read()).previewQuality).toBe('high');
  });

  it('lets an administrator change how round the application is, and tells anybody the level', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const changed = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ roundness: 'round' }),
    });

    expect(changed.status).toBe(200);
    expect((await settings.read()).roundness).toBe('round');

    const told = await app.request(`${BASE}/api/appearance`);

    expect(told.status).toBe(200);
    expect(await told.json()).toMatchObject({ roundness: 'round' });
  });

  it('lets an administrator write a message for the way in, and shows it with the faces', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);
    const message = { text: 'Welcome home', colour: '#FF8800' };

    const changed = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ wayInMessage: message }),
    });

    expect(changed.status).toBe(200);
    expect((await settings.read()).wayInMessage).toEqual(message);

    const wayIn = await app.request(`${BASE}/api/profiles/everyone`, { headers: { cookie } });

    expect(await wayIn.json()).toMatchObject({ message });
  });

  it('refuses a message colour that is not a hex code', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ wayInMessage: { text: 'Hi', colour: 'orange' } }),
    });

    expect(response.status).toBe(400);
    expect((await settings.read()).wayInMessage ?? null).toBeNull();
  });

  it('lets an administrator hide alerts from the overview, keeping each one once', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const changed = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ hiddenAlerts: ['memory', 'playback-problems', 'memory'] }),
    });

    expect(changed.status).toBe(200);
    expect(await changed.json()).toMatchObject({ hiddenAlerts: ['memory', 'playback-problems'] });
    expect((await settings.read()).hiddenAlerts).toEqual(['memory', 'playback-problems']);

    const overview = await app.request(`${BASE}/api/admin/overview`, { headers: { cookie } });

    expect(await overview.json()).toMatchObject({
      settings: { hiddenAlerts: ['memory', 'playback-problems'] },
    });
  });

  it('refuses to hide an alert it does not know', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ hiddenAlerts: ['toaster'] }),
    });

    expect(response.status).toBe(400);
    expect((await settings.read()).hiddenAlerts).toEqual([]);
  });

  it('refuses a level of roundness it does not know', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ roundness: 'square' }),
    });

    expect(response.status).toBe(400);
    expect((await settings.read()).roundness).toBe('default');
  });

  it('shuts the faces away from the way in, and opens them again', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    expect((await settings.read()).showsProfilesBeforeSignIn).toBe(true);

    const shut = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ showsProfilesBeforeSignIn: false }),
    });

    expect(shut.status).toBe(200);
    expect((await settings.read()).showsProfilesBeforeSignIn).toBe(false);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ showsProfilesBeforeSignIn: true }),
    });

    expect((await settings.read()).showsProfilesBeforeSignIn).toBe(true);
  });

  it('changes the catalogue key alone', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ catalogueApiKey: 'a-key' }),
    });

    expect(response.status).toBe(200);
    expect((await settings.read()).catalogueApiKey).toBe('a-key');
  });

  it('changes the hardware backend alone', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ hardwareAccel: 'nvenc' }),
    });

    expect((await settings.read()).hardwareAccel).toBe('nvenc');
  });

  it('leaves a setting alone when a change does not mention it', async () => {
    const { app, auth, store, permissions, settings } = build();
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ hardwareAccel: 'nvenc' }),
    });

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ catalogueApiKey: 'a-key' }),
    });

    const current = await settings.read();

    expect(current).toMatchObject({ hardwareAccel: 'nvenc', catalogueApiKey: 'a-key' });
  });
});

describe('trying the hardware', () => {
  const REPORT = {
    accel: 'nvenc',
    encoder: 'h264_nvenc',
    decodesOnDevice: true,
    encodesOnDevice: true,
    speed: 14.2,
    softwareSpeed: 3.1,
    reason: null,
  };

  const asking = (body: object, cookie: string) => ({
    method: 'POST',
    headers: { cookie, origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  it('tries the setting saved, and says what the hardware did', async () => {
    const testHardware = vi.fn(() => Promise.resolve(REPORT));
    const { app, auth, store, permissions } = build({ testHardware });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/hardware/test`, asking({}, cookie));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(REPORT);
    expect(testHardware).toHaveBeenCalledWith('');
  });

  it('tries the setting chosen before it is saved, where one is named', async () => {
    const testHardware = vi.fn(() => Promise.resolve(REPORT));
    const { app, auth, store, permissions } = build({ testHardware });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/hardware/test`, asking({ accel: 'vaapi' }, cookie));

    expect(testHardware).toHaveBeenCalledWith('vaapi');
  });

  it('says so when the media service could not be asked', async () => {
    const { app, auth, store, permissions } = build({ testHardware: () => Promise.resolve(null) });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/hardware/test`, asking({}, cookie));

    expect(response.status).toBe(503);
  });

  it('is for administrators only', async () => {
    const { app, auth } = build({ testHardware: () => Promise.resolve(REPORT) });
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/hardware/test`, asking({}, cookie));

    expect(response.status).toBe(403);
  });
});

describe('placing streams on graphics devices', () => {
  const device = (id: string) => ({
    id,
    name: id,
    vendor: 'nvidia' as const,
    accels: ['nvenc'],
    probed: true,
    encoders: ['h264_nvenc'],
    capacity: 8,
    streams: 0,
    busyPercent: null,
  });

  it('lists the devices found, in the order saved, with any found since last', async () => {
    const { app, auth, store, permissions, settings } = build({
      transcodeDevices: () => Promise.resolve([device('a'), device('b'), device('c')]),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await settings.write({
      hardwareDevices: [
        { id: 'b', isOn: true, maxStreams: 3 },
        { id: 'a', isOn: false, maxStreams: null },
      ],
    });

    const response = await app.request(`${BASE}/api/admin/hardware/devices`, {
      headers: { cookie, origin: BASE },
    });
    const body = z
      .object({
        devices: z.array(
          z.object({
            id: z.string(),
            isOn: z.boolean(),
            maxStreams: z.number().nullable(),
            position: z.number(),
          }),
        ),
      })
      .parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.devices).toEqual([
      { id: 'b', isOn: true, maxStreams: 3, position: 0 },
      { id: 'a', isOn: false, maxStreams: null, position: 1 },
      { id: 'c', isOn: true, maxStreams: null, position: 2 },
    ]);
  });

  it('lists none where the media service cannot say', async () => {
    const { app, auth, store, permissions } = build({
      transcodeDevices: () => Promise.reject(new Error('down')),
    });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/hardware/devices`, {
      headers: { cookie, origin: BASE },
    });

    expect(await response.json()).toEqual({ devices: [] });
  });

  it('is for administrators only', async () => {
    const { app, auth } = build({ transcodeDevices: () => Promise.resolve([device('a')]) });
    const cookie = await signedIn(app, auth);

    const response = await app.request(`${BASE}/api/admin/hardware/devices`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(403);
  });

  it('saves how streams are spread, and tells the media service', async () => {
    const placeDevices = vi.fn(() => Promise.resolve());
    const { app, auth, store, permissions, settings } = build({ placeDevices });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    const response = await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({
        spreadAcrossDevices: true,
        hardwareDevices: [{ id: 'a', isOn: true, maxStreams: 4 }],
        whenDevicesFull: 'preferred',
      }),
    });

    expect(response.status).toBe(200);
    expect(await settings.read()).toMatchObject({
      spreadAcrossDevices: true,
      hardwareDevices: [{ id: 'a', isOn: true, maxStreams: 4 }],
      whenDevicesFull: 'preferred',
    });
    expect(placeDevices).toHaveBeenCalledOnce();
  });

  it('does not tell the media service about a change that is not about placement', async () => {
    const placeDevices = vi.fn(() => Promise.resolve());
    const { app, auth, store, permissions } = build({ placeDevices });
    const cookie = await signedInAsAdmin(app, auth, store, permissions);

    await app.request(`${BASE}/api/admin/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json', cookie, origin: BASE },
      body: JSON.stringify({ hardwareAccel: 'nvenc' }),
    });

    expect(placeDevices).not.toHaveBeenCalled();
  });
});
