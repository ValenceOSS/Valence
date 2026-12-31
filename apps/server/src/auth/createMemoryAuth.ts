import { SUBTITLE_DEFAULTS } from "@ValenceContracts/schemas/SubtitleSettings";
import { DEFAULT_RELEASE_TYPES } from "@ValenceContracts/schemas/MediaRequest";
import { PRE_TRANSCODING_DEFAULTS } from "@ValenceContracts/schemas/PreTranscoding";
import { SEERR_DEFAULTS } from "@ValenceContracts/schemas/SeerrLink";
import { MUSICBRAINZ_SERVER_DEFAULTS } from "@ValenceContracts/schemas/MusicBrainzServer";
import { EMAIL_DEFAULTS } from "@ValenceContracts/schemas/EmailSettings";
import { LINK_SETTINGS_DEFAULTS } from "@ValenceServer/linking/LinkSettings";
import { CHAPTER_SETTINGS_DEFAULTS } from "@ValenceContracts/schemas/ChapterSettings";
import { PRE_ROLL_DEFAULTS } from "@ValenceContracts/schemas/PreRollSettings";
import { memoryAdapter } from "better-auth/adapters/memory";
import { createAuth } from "@ValenceServer/auth/Auth";
import { hashQuickly } from "@ValenceServer/auth/hashQuickly";
import { verifyQuickly } from "@ValenceServer/auth/verifyQuickly";
import type { ValenceAuth } from "@ValenceServer/auth/Auth";
import { readEnv } from "@ValenceServer/env/Env";
import type { Env } from "@ValenceServer/env/Env";
import { createMemorySettingsStore } from "@ValenceServer/settings/createMemorySettingsStore";
import { EVERY_APP_ALLOWED } from "@ValenceContracts/schemas/AllowedApps";
import type { SettingsStore } from "@ValenceServer/settings/ServerSettings";

const TEST_SECRET = "valence-test-secret-value-at-least-32-chars";

type MemoryUserRow = { id: string; role?: string };

type MemorySessionRow = { id: string; token: string; ipAddress?: string | null };

type LoggedLine = { level: string; message: string };

/**
 * Builds the empty tables the in-memory auth adapter works against, one per table the auth library
 * expects to find, so that a fresh store is a fresh store rather than one carrying the last test's
 * rows.
 *
 * @returns The tables, all empty.
 */
const emptyStore = (): {
  user: MemoryUserRow[];
  session: MemorySessionRow[];
  account: never[];
  verification: never[];
  twoFactor: never[];
  passkey: never[];
  deviceCode: never[];
  jwks: never[];
  apikey: never[];
} => ({
  user: [],
  session: [],
  account: [],
  verification: [],
  twoFactor: [],
  passkey: [],
  deviceCode: [],
  jwks: [],
  apikey: [],
});

/**
 * Builds an authentication layer and settings store held in memory, so the HTTP surface can be
 * tested without Postgres. Models the behaviour the routes depend on — signing up, signing in,
 * sessions, missing accounts — and nothing else. What the library would have written to the console
 * about a refusal is kept with the rest of the state instead, where a test can read it.
 *
 * @param overrides - Anything to start with, such as accounts that already exist.
 * @returns The authentication layer, its settings store, and the state behind them.
 */
const createMemoryAuth = (
  overrides: Partial<NodeJS.ProcessEnv> = {},
): {
  auth: ValenceAuth;
  settings: SettingsStore;
  profiles: string[];
  changed: string[];
  resetLinks: { email: string; url: string }[];
  sessionsStarted: { sessionId: string; userAgent: string | null }[];
  sessionsEnded: string[];
  codesIssued: { userCode: string; userAgent: string | null }[];
  logged: LoggedLine[];
  store: ReturnType<typeof emptyStore>;
} => {
  const logged: LoggedLine[] = [];
  const sessionsStarted: { sessionId: string; userAgent: string | null }[] = [];
  const sessionsEnded: string[] = [];
  const codesIssued: { userCode: string; userAgent: string | null }[] = [];
  const profiles: string[] = [];
  const changed: string[] = [];
  const resetLinks: { email: string; url: string }[] = [];
  const store = emptyStore();

  const env: Env = readEnv({
    BETTER_AUTH_SECRET: TEST_SECRET,
    BETTER_AUTH_URL: "http://localhost:8420",
    TRUSTED_ORIGINS: "http://localhost:8420,http://localhost:5173",
    AUTH_RATE_LIMIT_ENABLED: "false",
    ...overrides,
  });

  const settings = createMemorySettingsStore({
    trustedOrigins: env.TRUSTED_ORIGINS,
    cookieSecure: env.COOKIE_SECURE ?? false,
    setupCompletedAt: null,
    setupFlow: "finished",
    catalogueApiKey: "",
    hardwareAccel: "",
    spreadAcrossDevices: false,
    hardwareDevices: [],
    whenDevicesFull: "software",
    previewQuality: "high",
    usesKeyframeThumbnails: false,
    showsProfilesBeforeSignIn: true,
    allowedApps: EVERY_APP_ALLOWED,
    seededJobTriggerKinds: [],
    seededRoleNames: [],
    pushPublicKey: "",
    pushPrivateKey: "",
    usesPushRelay: false,
    pushRelayServerId: "",
    pushRelayCredential: "",
    pushRelayCredentialExpiresAt: null,
    mediaDigestReadTo: null,
    jobsTimezone: "",
    certificationRegion: "GB",
    fetchesCatalogueTrailers: false,
    playsCatalogueTrailers: false,
    showsCalendar: false,
    usesShortSegments: true,
    playsEpisodesGapless: true,
    requestReleaseTypes: [...DEFAULT_RELEASE_TYPES],
    controlsConnectedApps: false,
    findsFaces: false,
    findsSongs: false,
    fetchesMusicDetails: false,
    audioDbKey: "",
    omdbKey: "",
    fanartKey: "",
    klipyKey: "",
    lastFmKey: "",
    youTubeKey: "",
    hardcoverKey: "",
    ownerAccountId: "",
    splashscreenFile: null,
    libraryLocks: {},
    buckets: [],
    brandLogoFile: null,
    brand: { name: null, accent: null, description: null },
    streamLimits: { accounts: {}, roles: {} },
    wayInMessage: null,
    announcement: null,
    reencodesAwaitingReviewCap: 5,
    keepsDownloadsForDays: 14,
    roundness: "default",
    language: null,
    hiddenAlerts: [],
    preTranscoding: PRE_TRANSCODING_DEFAULTS,
    seerr: SEERR_DEFAULTS,
    musicBrainz: MUSICBRAINZ_SERVER_DEFAULTS,
    email: EMAIL_DEFAULTS,
    subtitles: SUBTITLE_DEFAULTS,
    pluginTrustedKeys: [],
    telemetryEnabled: false,
    telemetryInstallId: "",
    linking: LINK_SETTINGS_DEFAULTS,
    chapters: CHAPTER_SETTINGS_DEFAULTS,
    preRoll: PRE_ROLL_DEFAULTS,
  });

  const auth = createAuth({
    env,
    database: memoryAdapter(store),
    settings,
    cookieSecure: env.COOKIE_SECURE ?? false,
    passwordHashing: { hash: hashQuickly, verify: verifyQuickly },
    logger: {
      log: (level, message) => {
        logged.push({ level, message });
      },
    },
    onUserCreated: (userId) => {
      profiles.push(userId);

      return Promise.resolve();
    },
    onUserChanged: (userId) => {
      changed.push(userId);

      return Promise.resolve();
    },
    onPasswordResetRequested: (email, url) => {
      resetLinks.push({ email, url });

      return Promise.resolve();
    },
    onSessionStarted: (sessionId, headers) => {
      sessionsStarted.push({ sessionId, userAgent: headers?.get("user-agent") ?? null });

      return Promise.resolve();
    },
    onSessionEnded: (sessionId) => {
      sessionsEnded.push(sessionId);
    },
    onDeviceCodeIssued: (userCode, headers) => {
      codesIssued.push({ userCode, userAgent: headers?.get("user-agent") ?? null });
    },
  });

  return {
    auth,
    settings,
    profiles,
    changed,
    resetLinks,
    sessionsStarted,
    sessionsEnded,
    codesIssued,
    logged,
    store,
  };
};

export { createMemoryAuth };
