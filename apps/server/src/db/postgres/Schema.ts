import { searchCopyOf } from "@ValenceServer/db/postgres/searchCopyOf";
import { namesWithin } from "@ValenceServer/db/postgres/namesWithin";
import { MUSIC_PLAYED_FROM_KINDS } from "@ValenceContracts/schemas/MusicPlayedFrom";
import type { ProfileLook } from "@ValenceContracts/schemas/ProfileLook";
import { HIGHER_PROFILE_ASKS } from "@ValenceContracts/schemas/HigherProfileAsks";
import { ARTIST_SEPARATORS } from "@ValenceContracts/schemas/ArtistSeparators";
import { COVER_SHAPES } from "@ValenceContracts/schemas/CoverShape";
import { SCREEN_TIME_COUNTS, SCREEN_TIME_ENDINGS } from "@ValenceContracts/schemas/ScreenTime";
import { AUDIOBOOK_MATCH_STATES } from "@ValenceContracts/schemas/AudiobookMatch";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { HeldAppearances, HeldSongs } from "@ValenceServer/onScreen/HeldOnScreen";
import type { Message } from "@ValenceI18n/MessageSchema";
import type { NotificationPicture } from "@ValenceContracts/schemas/Notification";
import type { XtreamSettings } from "@ValenceServer/live/XtreamSettings";
import type { Fulfilment } from "@ValenceContracts/schemas/ArrApp";
import type { SongRules, TitleRules } from "@ValenceContracts/schemas/SmartRules";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import type { Avatar, PhotoFrame } from "@ValenceContracts/schemas/ViewerProfile";
import type { DeviceIdentity } from "@ValenceContracts/schemas/DeviceIdentity";
import type { DiscordPresence } from "@ValenceContracts/schemas/DiscordPresence";

const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("emailVerified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  twoFactorEnabled: boolean("twoFactorEnabled").default(false),
  role: text("role"),
  banned: boolean("banned").default(false),
  banReason: text("banReason"),
  banExpires: timestamp("banExpires"),
  username: text("username").unique(),
  displayUsername: text("displayUsername"),
  discordId: text("discordId"),
});

const accountActivity = pgTable("account_activity", {
  userId: text("userId")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  lastSignInAt: timestamp("lastSignInAt").notNull().defaultNow(),
  signInCount: integer("signInCount").notNull().default(0),
});

const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expiresAt").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: text("impersonatedBy"),
  deviceId: text("deviceId"),
  device: jsonb("device").$type<DeviceIdentity>(),
  lastActiveAt: timestamp("lastActiveAt"),
});

const deviceName = pgTable(
  "device_name",
  {
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    deviceId: text("deviceId").notNull(),
    name: text("name").notNull(),
    renamedAt: timestamp("renamedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.deviceId] })],
);

const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  issuer: text("issuer"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: timestamp("accessTokenExpiresAt"),
  refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull(),
});

const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

const twoFactor = pgTable("twoFactor", {
  id: text("id").primaryKey(),
  secret: text("secret").notNull(),
  backupCodes: text("backupCodes").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  verified: boolean("verified").default(false),
  failedVerificationCount: integer("failedVerificationCount").default(0),
  lockedUntil: timestamp("lockedUntil"),
});

const passkey = pgTable("passkey", {
  id: text("id").primaryKey(),
  name: text("name"),
  publicKey: text("publicKey").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  credentialID: text("credentialID").notNull(),
  counter: integer("counter").notNull(),
  deviceType: text("deviceType").notNull(),
  backedUp: boolean("backedUp").notNull(),
  transports: text("transports"),
  createdAt: timestamp("createdAt"),
  aaguid: text("aaguid"),
});

const deviceCode = pgTable("deviceCode", {
  id: text("id").primaryKey(),
  deviceCode: text("deviceCode").notNull(),
  userCode: text("userCode").notNull(),
  userId: text("userId").references(() => user.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expiresAt").notNull(),
  status: text("status").notNull(),
  lastPolledAt: timestamp("lastPolledAt"),
  pollingInterval: integer("pollingInterval"),
  clientId: text("clientId"),
  scope: text("scope"),
});

const jwks = pgTable("jwks", {
  id: text("id").primaryKey(),
  publicKey: text("publicKey").notNull(),
  privateKey: text("privateKey").notNull(),
  createdAt: timestamp("createdAt").notNull(),
  expiresAt: timestamp("expiresAt"),
  alg: text("alg"),
  crv: text("crv"),
});

const apikey = pgTable("apikey", {
  id: text("id").primaryKey(),
  configId: text("configId").notNull(),
  name: text("name"),
  start: text("start"),
  referenceId: text("referenceId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  prefix: text("prefix"),
  key: text("key").notNull(),
  refillInterval: integer("refillInterval"),
  refillAmount: integer("refillAmount"),
  lastRefillAt: timestamp("lastRefillAt"),
  enabled: boolean("enabled").default(true),
  rateLimitEnabled: boolean("rateLimitEnabled").default(true),
  rateLimitTimeWindow: integer("rateLimitTimeWindow"),
  rateLimitMax: integer("rateLimitMax"),
  requestCount: integer("requestCount").default(0),
  remaining: integer("remaining"),
  lastRequest: timestamp("lastRequest"),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").notNull(),
  updatedAt: timestamp("updatedAt").notNull(),
  permissions: text("permissions"),
  metadata: text("metadata"),
});

const library = pgTable("library", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  flavour: text("flavour"),
  path: text("path").notNull().unique(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  lastScannedAt: timestamp("lastScannedAt"),
  lastScanAdded: integer("lastScanAdded"),
  lastScanUpdated: integer("lastScanUpdated"),
  lastScanRemoved: integer("lastScanRemoved"),
  lastScanFailed: integer("lastScanFailed"),
  defaultAudioLanguage: text("defaultAudioLanguage"),
  filesAtOnce: integer("filesAtOnce"),
  generation: integer("generation").notNull().default(0),
  takesRequests: boolean("takesRequests").notNull().default(true),
  requestProfileId: text("requestProfileId"),
  requestPath: text("requestPath"),
  keepsShowsTogether: boolean("keepsShowsTogether").notNull().default(true),
  higherProfileAsks: text("higherProfileAsks", { enum: HIGHER_PROFILE_ASKS })
    .notNull()
    .default("ask"),
  requestFulfilment: jsonb("requestFulfilment").$type<Fulfilment>(),
  linkedServerId: text("linkedServerId").references((): AnyPgColumn => linkedServer.id, {
    onDelete: "cascade",
  }),
  isStreamed: boolean("isStreamed").notNull().default(false),
  metadataLanguage: text("metadataLanguage"),
  usesOriginalTitle: boolean("usesOriginalTitle").notNull().default(false),
  writesNfo: boolean("writesNfo").notNull().default(false),
  looksUpArtwork: boolean("looksUpArtwork").notNull().default(true),
  splitsArtistsOn: text("splitsArtistsOn", { enum: ARTIST_SEPARATORS }).notNull().default("listed"),
  measuresLoudness: boolean("measuresLoudness").notNull().default(true),
  coverShape: text("coverShape", { enum: COVER_SHAPES }).notNull().default("square"),
});

const viewerProfile = pgTable(
  "viewer_profile",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    colour: text("colour").notNull(),
    avatarStyle: text("avatarStyle"),
    avatarSeed: text("avatarSeed"),
    photoPath: text("photoPath"),
    avatarLook: jsonb("avatarLook").$type<Avatar>(),
    profileLook: jsonb("profileLook").$type<ProfileLook>(),
    askStillWatchingAfter: integer("askStillWatchingAfter").notNull().default(4),
    showsWhatIamWatching: boolean("showsWhatIamWatching").notNull().default(false),
    discordPresence: jsonb("discordPresence").$type<DiscordPresence>(),
    prefersBestCopy: boolean("prefersBestCopy").notNull().default(false),
    showsSeasonalRows: boolean("showsSeasonalRows").notNull().default(true),
    skipsIntros: boolean("skipsIntros").notNull().default(false),
    showsOnScreen: boolean("showsOnScreen").notNull().default(true),
    language: text("language"),
    isOwner: boolean("isOwner").notNull().default(false),
    pinHash: text("pinHash"),
    pinFailures: integer("pinFailures").notNull().default(0),
    pinLockedUntil: timestamp("pinLockedUntil"),
    mayRequest: boolean("mayRequest").notNull().default(true),
    isKids: boolean("isKids").notNull().default(false),
    hidesExplicitMusic: boolean("hidesExplicitMusic").notNull().default(false),
    mayJoinParties: boolean("mayJoinParties").notNull().default(true),
    mayChangeSettings: boolean("mayChangeSettings").notNull().default(true),
    ownerOf: text("ownerOf").generatedAlwaysAs(
      sql`case when ${sql.identifier("isOwner")} then ${sql.identifier("userId")} end`,
    ),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    index("viewer_profile_user_idx").on(table.userId),
    uniqueIndex("viewer_profile_owner_idx").on(table.ownerOf),
  ],
);

const sessionProfile = pgTable("session_profile", {
  sessionId: text("sessionId")
    .primaryKey()
    .references(() => session.id, { onDelete: "cascade" }),
  profileId: text("profileId")
    .notNull()
    .references(() => viewerProfile.id, { onDelete: "cascade" }),
  chosenAt: timestamp("chosenAt").notNull().defaultNow(),
});

const apiKeyProfile = pgTable("api_key_profile", {
  keyId: text("keyId")
    .primaryKey()
    .references(() => apikey.id, { onDelete: "cascade" }),
  profileId: text("profileId")
    .notNull()
    .references(() => viewerProfile.id, { onDelete: "cascade" }),
});

const profileLibraryBlock = pgTable(
  "profile_library_block",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    blockedAt: timestamp("blockedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.libraryId] }),
    index("profile_library_block_library_idx").on(table.libraryId),
  ],
);

const profileAgeCeiling = pgTable(
  "profile_age_ceiling",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    maximumAge: integer("maximumAge").notNull(),
    allowsUnrated: boolean("allowsUnrated").notNull().default(false),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.libraryId] }),
    index("profile_age_ceiling_library_idx").on(table.libraryId),
    check("profile_age_ceiling_range", sql`${table.maximumAge} between 0 and 21`),
  ],
);

const profileScreenTime = pgTable("profile_screen_time", {
  profileId: text("profileId")
    .primaryKey()
    .references(() => viewerProfile.id, { onDelete: "cascade" }),
  weekdayMinutes: integer("weekdayMinutes"),
  weekendMinutes: integer("weekendMinutes"),
  bedtimeFrom: integer("bedtimeFrom"),
  bedtimeUntil: integer("bedtimeUntil"),
  counts: text("counts", { enum: SCREEN_TIME_COUNTS }).notNull().default("everything"),
  whenTimeIsUp: text("whenTimeIsUp", { enum: SCREEN_TIME_ENDINGS }).notNull().default("finish"),
  lateUntil: timestamp("lateUntil"),
  setAt: timestamp("setAt").notNull().defaultNow(),
});

const screenTimeDay = pgTable(
  "screen_time_day",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    day: text("day").notNull(),
    videoSeconds: integer("videoSeconds").notNull().default(0),
    musicSeconds: integer("musicSeconds").notNull().default(0),
    booksSeconds: integer("booksSeconds").notNull().default(0),
    readingSeconds: integer("readingSeconds").notNull().default(0),
    extraSeconds: integer("extraSeconds").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.day] })],
);

const watchHistory = pgTable(
  "watch_history",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    startedAt: timestamp("startedAt").notNull().defaultNow(),
    lastWatchedAt: timestamp("lastWatchedAt").notNull().defaultNow(),
    secondsWatched: real("secondsWatched").notNull().default(0),
    isFinished: boolean("isFinished").notNull().default(false),
    importedFrom: text("importedFrom"),
    importKey: text("importKey").unique(),
    deviceLabel: text("deviceLabel"),
  },
  (table) => [
    index("watch_history_recent_idx").on(table.profileId, table.lastWatchedAt),
    index("watch_history_item_idx").on(table.mediaItemId),
  ],
);

const watchTally = pgTable(
  "watch_tally",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    secondsWatched: real("secondsWatched").notNull().default(0),
    timesFinished: integer("timesFinished").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.mediaItemId] }),
    index("watch_tally_item_idx").on(table.mediaItemId),
  ],
);

const watchProgress = pgTable(
  "watch_progress",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    copyId: text("copyId").references(() => mediaItem.id, { onDelete: "set null" }),
    positionSeconds: real("positionSeconds").notNull(),
    durationSeconds: real("durationSeconds").notNull(),
    isFinished: boolean("isFinished").notNull().default(false),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    index("watch_progress_media_item_idx").on(table.mediaItemId),

    uniqueIndex("watch_progress_profile_idx").on(table.profileId, table.mediaItemId),
    index("watch_progress_recent_idx").on(table.profileId, table.updatedAt),
  ],
);

const continueWatchingDismissal = pgTable(
  "continue_watching_dismissal",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    dismissedAt: timestamp("dismissedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.mediaItemId] }),
    index("continue_watching_dismissal_media_item_idx").on(table.mediaItemId),
  ],
);

const favourite = pgTable(
  "favourite",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    bookId: text("bookId").references(() => book.id, { onDelete: "cascade" }),
    keptAt: timestamp("keptAt").notNull().defaultNow(),
  },
  (table) => [
    index("favourite_media_item_idx").on(table.mediaItemId),
    index("favourite_book_id_idx").on(table.bookId),

    uniqueIndex("favourite_profile_idx").on(table.profileId, table.mediaItemId),
    uniqueIndex("favourite_profile_book_idx")
      .on(table.profileId, table.bookId)
      .where(sql`${table.bookId} is not null`),
    index("favourite_recent_idx").on(table.profileId, table.keptAt),
    check("favourite_one_subject", sql`num_nonnulls(${table.mediaItemId}, ${table.bookId}) = 1`),
  ],
);

const recentSearch = pgTable(
  "recent_search",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    words: text("words").notNull(),
    wordsKey: text("wordsKey").notNull(),
    searchedAt: timestamp("searchedAt").notNull(),
  },
  (table) => [
    uniqueIndex("recent_search_profile_words_idx").on(table.profileId, table.wordsKey),
    index("recent_search_profile_recent_idx").on(table.profileId, table.searchedAt),
  ],
);

const rating = pgTable(
  "rating",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "cascade" }),
    bookId: text("bookId").references(() => book.id, { onDelete: "cascade" }),
    stars: integer("stars").notNull(),
    ratedAt: timestamp("ratedAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("rating_profile_item_idx")
      .on(table.profileId, table.mediaItemId)
      .where(sql`${table.mediaItemId} is not null`),
    uniqueIndex("rating_profile_series_idx")
      .on(table.profileId, table.seriesId)
      .where(sql`${table.seriesId} is not null`),
    uniqueIndex("rating_profile_book_idx")
      .on(table.profileId, table.bookId)
      .where(sql`${table.bookId} is not null`),
    index("rating_item_idx").on(table.mediaItemId),
    index("rating_series_idx").on(table.seriesId),
    index("rating_book_idx").on(table.bookId),
    check(
      "rating_one_subject",
      sql`num_nonnulls(${table.mediaItemId}, ${table.seriesId}, ${table.bookId}) = 1`,
    ),
    check("rating_stars_range", sql`${table.stars} between 1 and 5`),
  ],
);

const hidden = pgTable(
  "hidden",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "cascade" }),
    libraryId: text("libraryId").references(() => library.id, { onDelete: "cascade" }),
    hiddenAt: timestamp("hiddenAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("hidden_profile_item_idx")
      .on(table.profileId, table.mediaItemId)
      .where(sql`${table.mediaItemId} is not null`),
    uniqueIndex("hidden_profile_series_idx")
      .on(table.profileId, table.seriesId)
      .where(sql`${table.seriesId} is not null`),
    uniqueIndex("hidden_profile_library_idx")
      .on(table.profileId, table.libraryId)
      .where(sql`${table.libraryId} is not null`),
    index("hidden_item_idx").on(table.mediaItemId),
    index("hidden_series_idx").on(table.seriesId),
    index("hidden_library_idx").on(table.libraryId),
    check(
      "hidden_one_subject",
      sql`num_nonnulls(${table.mediaItemId}, ${table.seriesId}, ${table.libraryId}) = 1`,
    ),
  ],
);

const libraryBlock = pgTable(
  "library_block",
  {
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    blockedAt: timestamp("blockedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.libraryId] }),
    index("library_block_library_idx").on(table.libraryId),
  ],
);

const ageCeiling = pgTable(
  "age_ceiling",
  {
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    maximumAge: integer("maximumAge").notNull(),
    allowsUnrated: boolean("allowsUnrated").notNull().default(false),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.libraryId] }),
    index("age_ceiling_library_idx").on(table.libraryId),
    check("age_ceiling_range", sql`${table.maximumAge} between 0 and 21`),
  ],
);

const ageException = pgTable(
  "age_exception",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "cascade" }),
    effect: text("effect").notNull(),
    grantedBy: text("grantedBy").references(() => user.id, { onDelete: "set null" }),
    grantedAt: timestamp("grantedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("age_exception_item_idx")
      .on(table.userId, table.mediaItemId)
      .where(sql`${table.mediaItemId} is not null`),
    uniqueIndex("age_exception_series_idx")
      .on(table.userId, table.seriesId)
      .where(sql`${table.seriesId} is not null`),
    index("age_exception_subject_item_idx").on(table.mediaItemId),
    index("age_exception_subject_series_idx").on(table.seriesId),
    check(
      "age_exception_one_subject",
      sql`num_nonnulls(${table.mediaItemId}, ${table.seriesId}) = 1`,
    ),
    check("age_exception_effect", sql`${table.effect} in ('allow', 'deny')`),
  ],
);

const profileTitleException = pgTable(
  "profile_title_exception",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "cascade" }),
    effect: text("effect").notNull(),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("profile_title_exception_item_idx")
      .on(table.profileId, table.mediaItemId)
      .where(sql`${table.mediaItemId} is not null`),
    uniqueIndex("profile_title_exception_series_idx")
      .on(table.profileId, table.seriesId)
      .where(sql`${table.seriesId} is not null`),
    index("profile_title_exception_subject_item_idx").on(table.mediaItemId),
    index("profile_title_exception_subject_series_idx").on(table.seriesId),
    check(
      "profile_title_exception_one_subject",
      sql`num_nonnulls(${table.mediaItemId}, ${table.seriesId}) = 1`,
    ),
    check("profile_title_exception_effect", sql`${table.effect} in ('allow', 'deny')`),
  ],
);

const preparedDownload = pgTable(
  "prepared_download",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    quality: text("quality").notNull(),
    audioLanguages: text("audioLanguages").array().notNull().default([]),
    renditionId: text("renditionId").notNull(),
    state: text("state").notNull().default("preparing"),
    progress: integer("progress").notNull().default(0),
    bytesPerSecond: bigint("bytesPerSecond", { mode: "number" }),
    secondsLeft: integer("secondsLeft"),
    sizeBytes: bigint("sizeBytes", { mode: "number" }),
    failure: jsonb("failure").$type<Message>(),
    askedFromClientId: text("askedFromClientId"),
    askedAt: timestamp("askedAt").notNull().defaultNow(),
    readyAt: timestamp("readyAt"),
  },
  (table) => [
    index("prepared_download_media_item_idx").on(table.mediaItemId),

    uniqueIndex("prepared_download_asked_idx").on(
      table.profileId,
      table.mediaItemId,
      table.quality,
    ),
    index("prepared_download_rendition_idx").on(table.renditionId),
    index("prepared_download_recent_idx").on(table.profileId, table.askedAt),
  ],
);

const downloadHolding = pgTable(
  "download_holding",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    clientId: text("clientId").notNull(),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    quality: text("quality").notNull(),
    heldAt: timestamp("heldAt").notNull().defaultNow(),
  },
  (table) => [
    index("download_holding_media_item_idx").on(table.mediaItemId),

    uniqueIndex("download_holding_one_idx").on(
      table.profileId,
      table.clientId,
      table.mediaItemId,
      table.quality,
    ),
    index("download_holding_profile_idx").on(table.profileId, table.heldAt),
  ],
);

const share = pgTable(
  "share",
  {
    id: text("id").primaryKey(),
    tokenHash: text("tokenHash").notNull(),
    kind: text("kind").notNull(),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "cascade" }),
    bookId: text("bookId").references(() => book.id, { onDelete: "cascade" }),
    createdBy: text("createdBy")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdByProfileId: text("createdByProfileId").references(() => viewerProfile.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    expiresAt: timestamp("expiresAt"),
    viewCap: integer("viewCap"),
    revokedAt: timestamp("revokedAt"),
  },
  (table) => [
    index("share_media_item_idx").on(table.mediaItemId),
    index("share_series_idx").on(table.seriesId),
    index("share_book_idx").on(table.bookId),

    uniqueIndex("share_token_idx").on(table.tokenHash),
    index("share_creator_idx").on(table.createdBy),
    check(
      "share_one_subject",
      sql`num_nonnulls(${table.mediaItemId}, ${table.seriesId}, ${table.bookId}) = 1`,
    ),
    check("share_kind", sql`${table.kind} in ('item', 'series', 'book')`),
    check("share_view_cap", sql`${table.viewCap} is null or ${table.viewCap} > 0`),
  ],
);

const calendarFeed = pgTable(
  "calendar_feed",
  {
    id: text("id").primaryKey(),
    tokenHash: text("tokenHash").notNull(),
    sealedToken: text("sealedToken").notNull(),
    ownerKey: text("ownerKey").notNull(),
    accountId: text("accountId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    profileId: text("profileId").references(() => viewerProfile.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    lastReadAt: timestamp("lastReadAt"),
  },
  (table) => [
    uniqueIndex("calendar_feed_token_idx").on(table.tokenHash),
    uniqueIndex("calendar_feed_owner_idx").on(table.ownerKey),
    index("calendar_feed_account_idx").on(table.accountId),
  ],
);

const logRecord = pgTable(
  "log_record",
  {
    id: text("id").primaryKey(),
    at: timestamp("at").notNull().defaultNow(),
    level: text("level").notNull(),
    source: text("source").notNull(),
    message: text("message").notNull(),
    detail: text("detail"),
    count: integer("count").notNull().default(1),
    sameEventKey: text("sameEventKey").notNull(),
    jobId: text("jobId"),
    jobKind: text("jobKind"),
    libraryId: text("libraryId"),
    mediaId: text("mediaId"),
    sessionId: text("sessionId"),
    requestId: text("requestId"),
    forgetAfter: timestamp("forgetAfter").notNull(),
  },
  (table) => [
    index("log_record_at_idx").on(table.at),
    index("log_record_level_idx").on(table.level, table.at),
    index("log_record_source_idx").on(table.source, table.at),
    index("log_record_job_idx").on(table.jobId),
    index("log_record_job_kind_idx").on(table.jobKind, table.at),
    index("log_record_library_idx").on(table.libraryId, table.at),
    index("log_record_media_idx").on(table.mediaId, table.at),
    index("log_record_session_idx").on(table.sessionId, table.at),
    index("log_record_request_idx").on(table.requestId, table.at),
    index("log_record_forget_idx").on(table.forgetAfter),
    index("log_record_same_event_idx").on(table.sameEventKey, table.at),
    check("log_record_count_positive", sql`${table.count} > 0`),
  ],
);

const jobRun = pgTable(
  "job_run",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    status: text("status").notNull(),
    subject: text("subject"),
    startedAt: timestamp("startedAt"),
    finishedAt: timestamp("finishedAt"),
    progress: jsonb("progress"),
    errorMessage: jsonb("errorMessage").$type<Message>(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    index("job_run_kind_idx").on(table.kind, table.createdAt),
    index("job_run_status_idx").on(table.status, table.createdAt),
  ],
);

const jobRunIssue = pgTable(
  "job_run_issue",
  {
    id: text("id").primaryKey(),
    jobRunId: text("jobRunId")
      .notNull()
      .references(() => jobRun.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    reason: jsonb("reason").$type<Message>().notNull(),
    atMs: bigint("atMs", { mode: "number" }).notNull(),
  },
  (table) => [index("job_run_issue_run_idx").on(table.jobRunId)],
);

const queuedJob = pgTable(
  "queued_job",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").notNull(),
    subject: text("subject"),
    state: text("state").notNull(),
    waitingKey: text("waitingKey"),
    attempts: integer("attempts").notNull().default(0),
    retryLimit: integer("retryLimit").notNull(),
    lastError: text("lastError"),
    runAfter: timestamp("runAfter").notNull(),
    claimedBy: text("claimedBy"),
    heardFromAt: timestamp("heardFromAt"),
    finishedAt: timestamp("finishedAt"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("queued_job_waiting_key_idx").on(table.kind, table.waitingKey),
    index("queued_job_next_idx").on(table.kind, table.state, table.runAfter),
    index("queued_job_subject_idx").on(table.subject, table.state),
    index("queued_job_finished_idx").on(table.state, table.finishedAt),
  ],
);

const jobSchedule = pgTable(
  "job_schedule",
  {
    queueName: text("queueName").notNull(),
    key: text("key").notNull(),
    cron: text("cron").notNull(),
    timezone: text("timezone").notNull(),
    nextRunAt: timestamp("nextRunAt").notNull(),
  },
  (table) => [primaryKey({ columns: [table.queueName, table.key] })],
);

const resourceSample = pgTable(
  "resource_sample",
  {
    id: text("id").primaryKey(),
    atMs: bigint("atMs", { mode: "number" }).notNull(),
    systemCpuPercent: real("systemCpuPercent").notNull(),
    loadAverage: real("loadAverage").notNull(),
    systemMemoryUsedBytes: bigint("systemMemoryUsedBytes", { mode: "number" }).notNull(),
    systemMemoryTotalBytes: bigint("systemMemoryTotalBytes", { mode: "number" }).notNull(),
    cpuCount: integer("cpuCount").notNull(),
    gpuPercent: real("gpuPercent"),
    networkReceivedBytesPerSecond: real("networkReceivedBytesPerSecond"),
    networkSentBytesPerSecond: real("networkSentBytesPerSecond"),
    streamedBytesPerSecond: real("streamedBytesPerSecond"),
    mediaUsedBytes: bigint("mediaUsedBytes", { mode: "number" }),
    mediaTotalBytes: bigint("mediaTotalBytes", { mode: "number" }),
  },
  (table) => [index("resource_sample_at_idx").on(table.atMs)],
);

const shareVisit = pgTable(
  "share_visit",
  {
    id: text("id").primaryKey(),
    shareId: text("shareId")
      .notNull()
      .references(() => share.id, { onDelete: "cascade" }),
    joiner: text("joiner").notNull(),
    firstSeenAt: timestamp("firstSeenAt").notNull().defaultNow(),
    lastSeenAt: timestamp("lastSeenAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("share_visit_joiner_idx").on(table.shareId, table.joiner),
    index("share_visit_share_idx").on(table.shareId),
  ],
);

const mediaSegment = pgTable(
  "media_segment",
  {
    id: text("id").primaryKey(),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    startSeconds: real("startSeconds").notNull(),
    endSeconds: real("endSeconds").notNull(),
    source: text("source").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("media_segment_kind_source_idx").on(table.mediaItemId, table.kind, table.source),
    index("media_segment_item_idx").on(table.mediaItemId),
  ],
);

const mediaOnScreen = pgTable("media_on_screen", {
  mediaItemId: text("mediaItemId")
    .primaryKey()
    .references(() => mediaItem.id, { onDelete: "cascade" }),
  faces: jsonb("faces").$type<HeldAppearances>(),
  facesOf: text("facesOf"),
  facesAgainAfter: timestamp("facesAgainAfter"),
  songs: jsonb("songs").$type<HeldSongs>(),
  songsOf: text("songsOf"),
  songsAgainAfter: timestamp("songsAgainAfter"),
});

const mediaOverride = pgTable(
  "media_override",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    externalId: text("externalId").notNull(),
    externalKind: text("externalKind").notNull(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    updatedBy: text("updatedBy"),
  },
  (table) => [
    uniqueIndex("media_override_path_idx").on(table.libraryId, table.path),
    index("media_override_library_idx").on(table.libraryId),
  ],
);

const mediaLeftOut = pgTable(
  "media_left_out",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    isFolder: boolean("isFolder").notNull().default(false),
    note: text("note"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    createdBy: text("createdBy"),
  },
  (table) => [
    uniqueIndex("media_left_out_path_idx").on(table.libraryId, table.path),
    index("media_left_out_library_idx").on(table.libraryId),
  ],
);

const mediaPreviewOverride = pgTable(
  "media_preview_override",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    atSeconds: integer("atSeconds").notNull(),
    durationSeconds: integer("durationSeconds"),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    updatedBy: text("updatedBy"),
  },
  (table) => [
    uniqueIndex("media_preview_override_path_idx").on(table.libraryId, table.path),
    index("media_preview_override_library_idx").on(table.libraryId),
  ],
);

const mediaArtworkChoice = pgTable(
  "media_artwork_choice",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    externalKind: text("externalKind").notNull(),
    externalId: text("externalId").notNull(),
    kind: text("kind").notNull(),
    url: text("url").notNull(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    updatedBy: text("updatedBy"),
  },
  (table) => [
    uniqueIndex("media_artwork_choice_title_idx").on(
      table.libraryId,
      table.externalKind,
      table.externalId,
      table.kind,
    ),
  ],
);

const wordRule = pgTable(
  "word_rule",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    field: text("field").notNull(),
    find: text("find").notNull(),
    replace: text("replace").notNull(),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [index("word_rule_library_idx").on(table.libraryId)],
);

const extraChoice = pgTable(
  "extra_choice",
  {
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    extraKind: text("extraKind"),
    parentPath: text("parentPath"),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("extra_choice_path_idx").on(table.libraryId, table.path)],
);

const episodePin = pgTable(
  "episode_pin",
  {
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    seasonNumber: integer("seasonNumber").notNull(),
    episodeNumber: integer("episodeNumber").notNull(),
    episodeNumberEnd: integer("episodeNumberEnd"),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("episode_pin_path_idx").on(table.libraryId, table.path)],
);

const versionChoice = pgTable(
  "version_choice",
  {
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    label: text("label"),
    isStanding: boolean("isStanding").notNull().default(false),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("version_choice_path_idx").on(table.libraryId, table.path)],
);

const mediaOrigin = pgTable(
  "media_origin",
  {
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    source: text("source").notNull(),
    via: text("via"),
    recordedAt: timestamp("recordedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("media_origin_path_idx").on(table.libraryId, table.path),
    check("media_origin_source", sql`${table.source} in ('upload', 'import')`),
  ],
);

const titleEdit = pgTable(
  "title_edit",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    subjectKey: text("subjectKey").notNull(),
    subjectKind: text("subjectKind").notNull(),
    field: text("field").notNull(),
    value: jsonb("value"),
    providerValue: jsonb("providerValue"),
    providerChangedAt: timestamp("providerChangedAt"),
    source: text("source").notNull().default("admin"),
    setAt: timestamp("setAt").notNull().defaultNow(),
    setBy: text("setBy").references(() => user.id, { onDelete: "set null" }),
  },
  (table) => [
    uniqueIndex("title_edit_field_idx").on(
      table.libraryId,
      table.subjectKey,
      table.field,
      table.source,
    ),
    index("title_edit_subject_idx").on(table.libraryId, table.subjectKey),
  ],
);

const titleChange = pgTable(
  "title_change",
  {
    id: text("id").primaryKey(),
    changeSetId: text("changeSetId").notNull(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    subjectKey: text("subjectKey").notNull(),
    subjectKind: text("subjectKind").notNull(),
    field: text("field").notNull(),
    before: jsonb("before").notNull(),
    after: jsonb("after").notNull(),
    action: text("action").notNull(),
    at: timestamp("at").notNull().defaultNow(),
    actorId: text("actorId").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actorName"),
  },
  (table) => [
    index("title_change_subject_idx").on(table.libraryId, table.subjectKey, table.at),
    index("title_change_set_idx").on(table.changeSetId),
  ],
);

const series = pgTable(
  "series",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    searchTitle: text("searchTitle").generatedAlwaysAs(
      searchCopyOf(sql`${sql.identifier("title")}`),
    ),
    externalId: text("externalId"),
    anilistId: integer("anilistId"),
    malId: integer("malId"),
    animeIdsCheckedAt: timestamp("animeIdsCheckedAt"),
    episodeOrder: text("episodeOrder"),
    episodeTotal: integer("episodeTotal"),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("series_key_idx").on(table.libraryId, table.key),
    index("series_library_idx").on(table.libraryId),
  ],
);

const seasonSource = pgTable(
  "season_source",
  {
    seriesId: text("seriesId")
      .notNull()
      .references(() => series.id, { onDelete: "cascade" }),
    seasonNumber: integer("seasonNumber").notNull(),
    externalId: text("externalId").notNull(),
    externalSeason: integer("externalSeason").notNull(),
    title: text("title").notNull(),
    year: integer("year"),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("season_source_season_idx").on(table.seriesId, table.seasonNumber)],
);

const mediaItem = pgTable(
  "media_item",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    title: text("title").notNull(),
    searchTitle: text("searchTitle").generatedAlwaysAs(
      searchCopyOf(sql`${sql.identifier("title")}`),
    ),
    sortTitle: text("sortTitle"),
    originalTitle: text("originalTitle"),
    year: integer("year"),
    sizeBytes: bigint("sizeBytes", { mode: "number" }).notNull(),
    modifiedAtMs: bigint("modifiedAtMs", { mode: "number" }).notNull(),
    container: text("container").notNull(),
    durationSeconds: real("durationSeconds").notNull(),
    bitrateKbps: integer("bitrateKbps"),
    videoCodec: text("videoCodec").notNull(),
    videoCodecTag: text("videoCodecTag"),
    videoRange: text("videoRange").notNull(),
    videoRangeBase: text("videoRangeBase"),
    videoBitDepth: integer("videoBitDepth"),
    canCopySegments: boolean("canCopySegments"),
    probeVersion: integer("probeVersion"),
    videoLevel: integer("videoLevel"),
    videoFrameRate: real("videoFrameRate"),
    videoIsInterlaced: boolean("videoIsInterlaced"),
    videoRefFrames: integer("videoRefFrames"),
    videoPixelAspect: text("videoPixelAspect"),
    videoRotationDegrees: integer("videoRotationDegrees"),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    audioStreams: jsonb("audioStreams").notNull(),
    subtitleStreams: jsonb("subtitleStreams").notNull(),
    chapters: jsonb("chapters"),
    foundChapters: jsonb("foundChapters"),
    chapterEdits: jsonb("chapterEdits"),
    parentId: text("parentId").references((): AnyPgColumn => mediaItem.id, {
      onDelete: "cascade",
    }),
    extraKind: text("extraKind"),
    versionLabel: text("versionLabel"),
    trailerKey: text("trailerKey"),
    originalLanguage: text("originalLanguage"),
    countries: jsonb("countries"),
    creators: jsonb("creators"),
    directors: jsonb("directors"),
    writers: jsonb("writers"),
    guestStars: jsonb("guestStars"),
    releaseDate: text("releaseDate"),
    budget: bigint("budget", { mode: "number" }),
    revenue: bigint("revenue", { mode: "number" }),
    catalogueStatus: text("catalogueStatus"),
    imdbId: text("imdbId"),
    rottenTomatoes: integer("rottenTomatoes"),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "set null" }),
    seriesTitle: text("seriesTitle"),
    searchSeriesTitle: text("searchSeriesTitle").generatedAlwaysAs(
      searchCopyOf(sql`${sql.identifier("seriesTitle")}`),
    ),
    seriesSortTitle: text("seriesSortTitle"),
    certifications: jsonb("certifications"),
    contentAdvice: jsonb("contentAdvice"),
    certificationAge: integer("certificationAge"),
    seasonNumber: integer("seasonNumber"),
    episodeNumber: integer("episodeNumber"),
    episodeNumberEnd: integer("episodeNumberEnd"),
    overview: text("overview"),
    tagline: text("tagline"),
    genres: jsonb("genres"),
    tags: jsonb("tags"),
    studios: jsonb("studios"),
    networks: jsonb("networks"),
    castMembers: jsonb("castMembers"),
    searchDetails: text("searchDetails").generatedAlwaysAs(
      searchCopyOf(sql`${sql.identifier("overview")}`, sql`${sql.identifier("tagline")}`),
    ),
    searchCast: text("searchCast").generatedAlwaysAs(
      searchCopyOf(namesWithin(sql`${sql.identifier("castMembers")}`)),
    ),
    rating: real("rating"),
    posterUrl: text("posterUrl"),
    backdropUrl: text("backdropUrl"),
    logoUrl: text("logoUrl"),
    artworkChangedAt: timestamp("artworkChangedAt"),
    externalId: text("externalId"),
    externalKind: text("externalKind"),
    catalogueEpisodeId: text("catalogueEpisodeId"),
    tvdbId: text("tvdbId"),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
    missingSince: timestamp("missingSince"),
    excludedAt: timestamp("excludedAt"),
  },
  (table) => [
    uniqueIndex("media_item_path_idx").on(table.libraryId, table.path),
    index("media_item_library_idx").on(table.libraryId),
    index("media_item_title_idx").on(table.title),
    index("media_item_added_at_idx").on(table.addedAt),
    index("media_item_rating_idx").on(table.rating.desc().nullsLast()),
    index("media_item_genres_idx").using("gin", table.genres),
    index("media_item_cast_idx").using("gin", table.castMembers),
    index("media_item_series_idx").on(table.seriesTitle, table.seasonNumber),
    index("media_item_series_id_idx").on(table.seriesId, table.seasonNumber),
    index("media_item_parent_idx").on(table.parentId),
  ],
);

const streamedChoice = pgTable("streamed_choice", {
  mediaItemId: text("mediaItemId")
    .primaryKey()
    .references(() => mediaItem.id, { onDelete: "cascade" }),
  pluginId: text("pluginId").notNull(),
  sourceId: text("sourceId").notNull(),
  streamKey: text("streamKey").notNull(),
  name: text("name").notNull(),
  infoHash: text("infoHash"),
  fileName: text("fileName"),
  sizeBytes: bigint("sizeBytes", { mode: "number" }),
  chosenAt: timestamp("chosenAt").notNull().defaultNow(),
});

const titleLikeness = pgTable(
  "title_likeness",
  {
    kind: text("kind").notNull(),
    catalogueId: text("catalogueId").notNull(),
    genreIds: jsonb("genreIds").$type<number[]>().notNull(),
    keywordIds: jsonb("keywordIds").$type<number[]>().notNull(),
    castIds: jsonb("castIds").$type<number[]>().notNull(),
    crewIds: jsonb("crewIds").$type<number[]>().notNull(),
    recommendedIds: jsonb("recommendedIds").$type<number[]>().notNull(),
    readAt: timestamp("readAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.kind, table.catalogueId] })],
);

const mediaPart = pgTable(
  "media_part",
  {
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    path: text("path").notNull(),
    sizeBytes: bigint("sizeBytes", { mode: "number" }).notNull(),
    modifiedAtMs: bigint("modifiedAtMs", { mode: "number" }).notNull(),
    durationSeconds: real("durationSeconds").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.mediaItemId, table.position] }),
    index("media_part_path_idx").on(table.path),
  ],
);

const mediaRendition = pgTable(
  "media_rendition",
  {
    id: text("id").primaryKey(),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("pinned"),
    path: text("path").notNull(),
    label: text("label").notNull(),
    quality: text("quality"),
    sizeBytes: bigint("sizeBytes", { mode: "number" }).notNull(),
    container: text("container").notNull(),
    durationSeconds: real("durationSeconds").notNull(),
    bitrateKbps: integer("bitrateKbps").notNull(),
    videoCodec: text("videoCodec").notNull(),
    videoCodecTag: text("videoCodecTag"),
    videoRange: text("videoRange").notNull(),
    videoRangeBase: text("videoRangeBase"),
    videoBitDepth: integer("videoBitDepth"),
    canCopySegments: boolean("canCopySegments"),
    videoLevel: integer("videoLevel"),
    videoFrameRate: real("videoFrameRate"),
    videoIsInterlaced: boolean("videoIsInterlaced"),
    videoRefFrames: integer("videoRefFrames"),
    videoPixelAspect: text("videoPixelAspect"),
    videoRotationDegrees: integer("videoRotationDegrees"),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    audioStreams: jsonb("audioStreams").notNull(),
    subtitleStreams: jsonb("subtitleStreams").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    createdBy: text("createdBy"),
  },
  (table) => [
    uniqueIndex("media_rendition_path_idx").on(table.path),
    index("media_rendition_item_idx").on(table.mediaItemId),
    check("media_rendition_kind", sql`${table.kind} in ('pinned')`),
  ],
);

const reencodeRequest = pgTable(
  "reencode_request",
  {
    id: text("id").primaryKey(),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    state: text("state").notNull().default("queued"),
    quality: text("quality"),
    videoCodec: text("videoCodec"),
    audio: text("audio").notNull(),
    originalPath: text("originalPath").notNull(),
    originalSizeBytes: bigint("originalSizeBytes", { mode: "number" }).notNull(),
    originalProbe: jsonb("originalProbe").notNull(),
    workingPath: text("workingPath").notNull(),
    asidePath: text("asidePath"),
    renditionId: text("renditionId"),
    samplePath: text("samplePath"),
    estimatedBytes: bigint("estimatedBytes", { mode: "number" }),
    producedBytes: bigint("producedBytes", { mode: "number" }),
    progress: integer("progress").notNull().default(0),
    bytesPerSecond: bigint("bytesPerSecond", { mode: "number" }),
    failure: jsonb("failure").$type<Message>(),
    askedBy: text("askedBy"),
    askedAt: timestamp("askedAt").notNull().defaultNow(),
    startedAt: timestamp("startedAt"),
    encodedAt: timestamp("encodedAt"),
    reviewedAt: timestamp("reviewedAt"),
    container: text("container"),
    maxBitrateKbps: integer("maxBitrateKbps"),
    placement: text("placement").notNull().default("hidden"),
    origin: text("origin").notNull().default("admin"),
  },
  (table) => [
    index("reencode_request_state_idx").on(table.state, table.askedAt),
    index("reencode_request_item_idx").on(table.mediaItemId),
    index("reencode_request_library_idx").on(table.libraryId),
    index("reencode_request_origin_idx").on(table.origin, table.state),
    check("reencode_request_mode", sql`${table.mode} in ('replace', 'keep', 'audioOnly')`),
    check(
      "reencode_request_state",
      sql`${table.state} in ('queued', 'encoding', 'verifying', 'awaitingReview', 'finished', 'rejected', 'failed', 'cancelled')`,
    ),
    check("reencode_request_container", sql`${table.container} in ('mp4', 'mkv')`),
    check("reencode_request_placement", sql`${table.placement} in ('hidden', 'beside')`),
    check("reencode_request_origin", sql`${table.origin} in ('admin', 'preTranscode')`),
  ],
);

const preTranscodeRefusal = pgTable(
  "pre_transcode_refusal",
  {
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    target: text("target").notNull(),
    code: text("code").notNull(),
    detail: jsonb("detail").$type<Message>().notNull(),
    refusedAt: timestamp("refusedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.mediaItemId, table.target] })],
);

const book = pgTable(
  "book",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    title: text("title").notNull(),
    searchTitle: text("searchTitle").generatedAlwaysAs(
      searchCopyOf(sql`${sql.identifier("title")}`),
    ),
    layout: text("layout").notNull(),
    direction: text("direction").notNull(),
    year: integer("year"),
    overview: text("overview"),
    genres: jsonb("genres"),
    authors: jsonb("authors"),
    rating: real("rating"),
    posterUrl: text("posterUrl"),
    externalId: text("externalId"),
    seriesName: text("seriesName"),
    seriesPosition: real("seriesPosition"),
    narrators: jsonb("narrators"),
    subtitle: text("subtitle"),
    publisher: text("publisher"),
    language: text("language"),
    keptFields: jsonb("keptFields"),
    matchedChapters: jsonb("matchedChapters"),
    foundChapters: jsonb("foundChapters"),
    chapterEdits: jsonb("chapterEdits"),
    matchState: text("matchState", { enum: AUDIOBOOK_MATCH_STATES }),
    isAbridged: boolean("isAbridged"),
    isCorrected: boolean("isCorrected").notNull().default(false),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("book_path_idx").on(table.libraryId, table.path),
    index("book_library_idx").on(table.libraryId),
    index("book_title_idx").on(table.title),
    check("book_layout_known", sql`${table.layout} in ('fixed', 'reflow', 'audio')`),
    check("book_direction_known", sql`${table.direction} in ('rightToLeft', 'leftToRight')`),
  ],
);

const bookChapter = pgTable(
  "book_chapter",
  {
    id: text("id").primaryKey(),
    bookId: text("bookId")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    number: real("number").notNull(),
    title: text("title").notNull(),
    format: text("format").notNull(),
    pageCount: integer("pageCount"),
    durationSeconds: real("durationSeconds"),
    marks: jsonb("marks"),
    sizeBytes: bigint("sizeBytes", { mode: "number" }).notNull(),
    modifiedAtMs: bigint("modifiedAtMs", { mode: "number" }).notNull(),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
    missingSince: timestamp("missingSince"),
  },
  (table) => [
    uniqueIndex("book_chapter_path_idx").on(table.bookId, table.path),
    index("book_chapter_order_idx").on(table.bookId, table.number),
    check(
      "book_chapter_format_known",
      sql`${table.format} in ('cbz', 'cbr', 'pdf', 'epub', 'm4b', 'm4a', 'mp3', 'aac', 'ogg', 'opus', 'flac')`,
    ),
  ],
);

const readingProgress = pgTable(
  "reading_progress",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    bookId: text("bookId")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => bookChapter.id, { onDelete: "cascade" }),
    pageNumber: integer("pageNumber"),
    fraction: real("fraction"),
    isFinished: boolean("isFinished").notNull().default(false),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    index("reading_progress_book_id_idx").on(table.bookId),
    index("reading_progress_chapter_idx").on(table.chapterId),

    uniqueIndex("reading_progress_profile_idx").on(table.profileId, table.chapterId),
    index("reading_progress_recent_idx").on(table.profileId, table.updatedAt),
    index("reading_progress_book_idx").on(table.profileId, table.bookId),
    check(
      "reading_progress_somewhere",
      sql`${table.pageNumber} is not null or ${table.fraction} is not null`,
    ),
  ],
);

const readingBookmark = pgTable(
  "reading_bookmark",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    bookId: text("bookId")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => bookChapter.id, { onDelete: "cascade" }),
    pageNumber: integer("pageNumber"),
    fraction: real("fraction"),
    pageShown: integer("pageShown"),
    excerpt: text("excerpt"),
    picture: text("picture"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    index("reading_bookmark_book_id_idx").on(table.bookId),
    index("reading_bookmark_chapter_idx").on(table.chapterId),
    index("reading_bookmark_book_idx").on(table.profileId, table.bookId),
    check(
      "reading_bookmark_somewhere",
      sql`${table.pageNumber} is not null or ${table.fraction} is not null`,
    ),
  ],
);

const listeningProgress = pgTable(
  "listening_progress",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    bookId: text("bookId")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => bookChapter.id, { onDelete: "cascade" }),
    positionSeconds: real("positionSeconds").notNull(),
    isFinished: boolean("isFinished").notNull().default(false),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    index("listening_progress_book_id_idx").on(table.bookId),
    index("listening_progress_chapter_idx").on(table.chapterId),

    uniqueIndex("listening_progress_book_idx").on(table.profileId, table.bookId),
    index("listening_progress_recent_idx").on(table.profileId, table.updatedAt),
  ],
);

const musicArtist = pgTable(
  "music_artist",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    searchName: text("searchName").generatedAlwaysAs(searchCopyOf(sql`${sql.identifier("name")}`)),
    nameKey: text("nameKey").notNull(),
    sortName: text("sortName").notNull(),
    musicbrainzId: text("musicbrainzId"),
    imagePath: text("imagePath"),
    pictureUrl: text("pictureUrl"),
    lookedUpAt: timestamp("lookedUpAt"),
    bannerPath: text("bannerPath"),
    bannerLookedUpAt: timestamp("bannerLookedUpAt"),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("music_artist_key_idx").on(table.libraryId, table.nameKey),
    index("music_artist_sort_idx").on(table.libraryId, table.sortName),
  ],
);

const musicArtistAlias = pgTable(
  "music_artist_alias",
  {
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    nameKey: text("nameKey").notNull(),
    name: text("name").notNull(),
    musicbrainzId: text("musicbrainzId"),
    artistId: text("artistId")
      .notNull()
      .references(() => musicArtist.id, { onDelete: "cascade" }),
    mergedAt: timestamp("mergedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.libraryId, table.nameKey] }),
    index("music_artist_alias_artist_idx").on(table.artistId),
  ],
);

const musicAlbum = pgTable(
  "music_album",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    artistId: text("artistId")
      .notNull()
      .references(() => musicArtist.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    searchTitle: text("searchTitle").generatedAlwaysAs(
      searchCopyOf(sql`${sql.identifier("title")}`),
    ),
    titleKey: text("titleKey").notNull(),
    year: integer("year"),
    genres: jsonb("genres"),
    isCompilation: boolean("isCompilation").notNull().default(false),
    artworkPath: text("artworkPath"),
    musicbrainzId: text("musicbrainzId"),
    releaseGroupMusicbrainzId: text("releaseGroupMusicbrainzId"),
    isCorrected: boolean("isCorrected").notNull().default(false),
    lookedUpAt: timestamp("lookedUpAt"),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("music_album_key_idx").on(table.libraryId, table.artistId, table.titleKey),
    index("music_album_release_group_idx").on(table.libraryId, table.releaseGroupMusicbrainzId),
    index("music_album_recent_idx").on(table.libraryId, table.addedAt),
    index("music_album_artist_idx").on(table.artistId),
  ],
);

const musicTrack = pgTable(
  "music_track",
  {
    mediaItemId: text("mediaItemId")
      .primaryKey()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    albumId: text("albumId")
      .notNull()
      .references(() => musicAlbum.id, { onDelete: "cascade" }),
    discNumber: integer("discNumber"),
    trackNumber: integer("trackNumber"),
    codec: text("codec").notNull(),
    isLossless: boolean("isLossless").notNull().default(false),
    isExplicit: boolean("isExplicit").notNull().default(false),
    bitDepth: integer("bitDepth"),
    sampleRate: integer("sampleRate"),
    lyrics: text("lyrics"),
    lyricsAreSynced: boolean("lyricsAreSynced").notNull().default(false),
    lyricsModifiedAtMs: bigint("lyricsModifiedAtMs", { mode: "number" }),
    lyricsLookedUpAt: timestamp("lyricsLookedUpAt"),
    videoKey: text("videoKey"),
    trackGainDb: doublePrecision("trackGainDb"),
    trackPeak: doublePrecision("trackPeak"),
    albumGainDb: doublePrecision("albumGainDb"),
    albumPeak: doublePrecision("albumPeak"),
    loudnessTriedAt: timestamp("loudnessTriedAt"),
  },
  (table) => [
    index("music_track_album_idx").on(table.albumId, table.discNumber, table.trackNumber),
  ],
);

const musicTrackArtist = pgTable(
  "music_track_artist",
  {
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    artistId: text("artistId")
      .notNull()
      .references(() => musicArtist.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.mediaItemId, table.artistId] }),
    index("music_track_artist_artist_idx").on(table.artistId),
  ],
);

const favouriteArtist = pgTable(
  "favourite_artist",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    artistId: text("artistId")
      .notNull()
      .references(() => musicArtist.id, { onDelete: "cascade" }),
    keptAt: timestamp("keptAt").notNull().defaultNow(),
  },
  (table) => [
    index("favourite_artist_artist_idx").on(table.artistId),

    primaryKey({ columns: [table.profileId, table.artistId] }),
    index("favourite_artist_recent_idx").on(table.profileId, table.keptAt),
  ],
);

const radioIcon = pgTable(
  "radio_icon",
  {
    stationKey: text("stationKey").notNull(),
    ownerId: text("ownerId").notNull(),
    url: text("url"),
    pictureName: text("pictureName"),
    setAt: timestamp("setAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.stationKey, table.ownerId] })],
);

const songLink = pgTable("song_link", {
  key: text("key").primaryKey(),
  mediaItemId: text("mediaItemId")
    .notNull()
    .references(() => mediaItem.id, { onDelete: "cascade" }),
  linkedAt: timestamp("linkedAt").notNull().defaultNow(),
});

const liveGuideOffset = pgTable(
  "live_guide_offset",
  {
    scope: text("scope").notNull(),
    key: text("key").notNull(),
    minutes: integer("minutes").notNull(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.scope, table.key] })],
);

const bookStanding = pgTable(
  "book_standing",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    bookId: text("bookId")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    note: text("note"),
    droppedAt: doublePrecision("droppedAt"),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.bookId] })],
);

const musicPreference = pgTable("music_preference", {
  profileId: text("profileId")
    .primaryKey()
    .references(() => viewerProfile.id, { onDelete: "cascade" }),
  country: text("country"),
  homeOrder: jsonb("homeOrder").$type<string[]>(),
  homeHidden: jsonb("homeHidden").$type<string[]>(),
  hero: text("hero"),
  heroLeavesOutRequests: boolean("heroLeavesOutRequests").notNull().default(true),
  blockedArtists: jsonb("blockedArtists").$type<string[]>(),
  blockedGenres: jsonb("blockedGenres").$type<string[]>(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

const homePreference = pgTable("home_preference", {
  profileId: text("profileId")
    .primaryKey()
    .references(() => viewerProfile.id, { onDelete: "cascade" }),
  leftOutLibraryIds: jsonb("leftOutLibraryIds").$type<string[]>(),
  leftOutGenres: jsonb("leftOutGenres").$type<string[]>(),
  leftOutSections: jsonb("leftOutSections").$type<string[]>(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

const musicPlay = pgTable(
  "music_play",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    trackId: text("trackId")
      .notNull()
      .references(() => musicTrack.mediaItemId, { onDelete: "cascade" }),
    playedAt: timestamp("playedAt").notNull().defaultNow(),
  },
  (table) => [
    index("music_play_track_id_idx").on(table.trackId),

    index("music_play_recent_idx").on(table.profileId, table.playedAt),
    index("music_play_track_idx").on(table.profileId, table.trackId),
  ],
);

const musicPlayedFrom = pgTable(
  "music_played_from",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: MUSIC_PLAYED_FROM_KINDS }).notNull(),
    refId: text("refId").notNull(),
    playedAt: timestamp("playedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.kind, table.refId] }),
    index("music_played_from_recent_idx").on(table.profileId, table.playedAt),
  ],
);

const playlist = pgTable(
  "playlist",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId").references(() => viewerProfile.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    description: text("description"),
    isShared: boolean("isShared").notNull().default(false),
    isOrdered: boolean("isOrdered").notNull().default(false),
    artworkPath: text("artworkPath"),
    artworkFrame: jsonb("artworkFrame").$type<PhotoFrame>(),
    rules: jsonb("rules").$type<SongRules>(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    index("playlist_owner_idx").on(table.profileId, table.updatedAt),
    index("playlist_shared_idx").on(table.isShared),
  ],
);

const playlistFolder = pgTable(
  "playlist_folder",
  {
    id: text("id").primaryKey(),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    parentId: text("parentId").references((): AnyPgColumn => playlistFolder.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [index("playlist_folder_owner_idx").on(table.profileId)],
);

const playlistFiling = pgTable(
  "playlist_filing",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    playlistId: text("playlistId")
      .notNull()
      .references(() => playlist.id, { onDelete: "cascade" }),
    folderId: text("folderId")
      .notNull()
      .references(() => playlistFolder.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.playlistId] }),
    index("playlist_filing_folder_idx").on(table.folderId),
  ],
);

const playlistEntry = pgTable(
  "playlist_entry",
  {
    id: text("id").primaryKey(),
    playlistId: text("playlistId")
      .notNull()
      .references(() => playlist.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "set null" }),
    missingTitle: text("missingTitle"),
    missingArtist: text("missingArtist"),
    missingAlbum: text("missingAlbum"),
    missingReleaseId: text("missingReleaseId"),
    missingAlbumType: text("missingAlbumType"),
    missingSeconds: integer("missingSeconds"),
    position: doublePrecision("position").notNull(),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
  },
  (table) => [
    index("playlist_entry_media_item_idx").on(table.mediaItemId),
    index("playlist_entry_order_idx").on(table.playlistId, table.position),
  ],
);

const uploadSession = pgTable(
  "upload_session",
  {
    id: text("id").primaryKey(),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    destination: text("destination").notNull(),
    staging: text("staging").notNull(),
    bytes: bigint("bytes", { mode: "number" }).notNull(),
    pieceBytes: integer("pieceBytes").notNull(),
    pieces: integer("pieces").notNull(),
    received: integer("received")
      .array()
      .notNull()
      .default(sql`'{}'::integer[]`),
    touchedAt: timestamp("touchedAt").notNull().defaultNow(),
  },
  (table) => [index("upload_session_touched_idx").on(table.touchedAt)],
);

const serverSetting = pgTable("server_setting", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

const mediaItemJob = pgTable(
  "media_item_job",
  {
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    completedAt: timestamp("completedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.mediaItemId, table.kind] }),
    index("media_item_job_kind_idx").on(table.kind),
  ],
);

const jobTrigger = pgTable(
  "job_trigger",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    trigger: jsonb("trigger").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [index("job_trigger_kind_idx").on(table.kind)],
);

const webhookSubscription = pgTable(
  "webhook_subscription",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    secret: text("secret").notNull(),
    preset: text("preset").notNull().default("generic"),
    events: jsonb("events").notNull(),
    filters: jsonb("filters").notNull().default({}),
    custom: jsonb("custom"),
    reachesLocalNetwork: boolean("reachesLocalNetwork").notNull().default(false),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    lastAttemptAt: timestamp("lastAttemptAt"),
    lastStatus: integer("lastStatus"),
    lastError: text("lastError"),
  },
  (table) => [index("webhook_subscription_enabled_idx").on(table.enabled)],
);

const webhookDelivery = pgTable(
  "webhook_delivery",
  {
    id: text("id").primaryKey(),
    subscriptionId: text("subscriptionId")
      .notNull()
      .references(() => webhookSubscription.id, { onDelete: "cascade" }),
    eventId: text("eventId").notNull(),
    event: text("event").notNull(),
    body: text("body").notNull(),
    attempts: integer("attempts").notNull().default(1),
    firstAttemptAt: timestamp("firstAttemptAt").notNull().defaultNow(),
    lastAttemptAt: timestamp("lastAttemptAt").notNull().defaultNow(),
    ok: boolean("ok").notNull().default(false),
    status: integer("status"),
    error: text("error"),
  },
  (table) => [
    uniqueIndex("webhook_delivery_occurrence_idx").on(table.subscriptionId, table.eventId),
    index("webhook_delivery_recent_idx").on(table.subscriptionId, table.lastAttemptAt),
    index("webhook_delivery_pruning_idx").on(table.lastAttemptAt),
  ],
);

const linkInvite = pgTable(
  "link_invite",
  {
    id: text("id").primaryKey(),
    codeHash: text("codeHash").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    expiresAt: timestamp("expiresAt").notNull(),
    usedAt: timestamp("usedAt"),
  },
  (table) => [uniqueIndex("link_invite_code_idx").on(table.codeHash)],
);

const linkedServer = pgTable(
  "linked_server",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    colour: text("colour").notNull(),
    address: text("address").notNull(),
    publicKey: jsonb("publicKey").notNull(),
    fingerprint: text("fingerprint").notNull(),
    state: text("state").notNull(),
    theirPairingId: text("theirPairingId"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    linkedAt: timestamp("linkedAt"),
    lastSeenAt: timestamp("lastSeenAt"),
    maximumAge: integer("maximumAge"),
    allowsUnrated: boolean("allowsUnrated").notNull().default(false),
    namesTravel: boolean("namesTravel").notNull().default(true),
    showsActivity: boolean("showsActivity").notNull().default(false),
    mostStreams: integer("mostStreams"),
    qualityCeiling: text("qualityCeiling"),
    takesTheirControls: boolean("takesTheirControls").notNull().default(true),
    allowsDownloads: boolean("allowsDownloads").notNull().default(false),
    takesTheirRequests: boolean("takesTheirRequests").notNull().default(false),
    findsTheirSubtitles: boolean("findsTheirSubtitles").notNull().default(true),
    playsDirect: boolean("playsDirect").notNull().default(false),
    invitesTheirPeople: boolean("invitesTheirPeople").notNull().default(true),
    pictureAt: text("pictureAt"),
  },
  (table) => [
    uniqueIndex("linked_server_fingerprint_idx").on(table.fingerprint),
    check(
      "linked_server_state",
      sql`${table.state} in ('awaitingThem', 'awaitingUs', 'linked', 'refused', 'unlinkedByThem', 'unlinked')`,
    ),
  ],
);

const linkGrant = pgTable(
  "link_grant",
  {
    linkedServerId: text("linkedServerId")
      .notNull()
      .references(() => linkedServer.id, { onDelete: "cascade" }),
    libraryId: text("libraryId")
      .notNull()
      .references(() => library.id, { onDelete: "cascade" }),
    grantedAt: timestamp("grantedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.linkedServerId, table.libraryId] }),
    index("link_grant_library_idx").on(table.libraryId),
  ],
);

const linkDecline = pgTable(
  "link_decline",
  {
    linkedServerId: text("linkedServerId")
      .notNull()
      .references(() => linkedServer.id, { onDelete: "cascade" }),
    libraryId: text("libraryId").notNull(),
    declinedAt: timestamp("declinedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.linkedServerId, table.libraryId] })],
);

const remotePerson = pgTable(
  "remote_person",
  {
    id: text("id").primaryKey(),
    linkedServerId: text("linkedServerId")
      .notNull()
      .references(() => linkedServer.id, { onDelete: "cascade" }),
    pseudonym: text("pseudonym").notNull(),
    name: text("name"),
    firstSeenAt: timestamp("firstSeenAt").notNull().defaultNow(),
    lastSeenAt: timestamp("lastSeenAt").notNull().defaultNow(),
    blockedAt: timestamp("blockedAt"),
  },
  (table) => [uniqueIndex("remote_person_pseudonym_idx").on(table.linkedServerId, table.pseudonym)],
);

const federationAudit = pgTable(
  "federation_audit",
  {
    id: text("id").primaryKey(),
    linkedServerId: text("linkedServerId")
      .notNull()
      .references(() => linkedServer.id, { onDelete: "cascade" }),
    remotePersonId: text("remotePersonId").references(() => remotePerson.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    mediaId: text("mediaId"),
    mediaTitle: text("mediaTitle"),
    outcome: text("outcome").notNull(),
    count: integer("count").notNull().default(1),
    sameEventKey: text("sameEventKey").notNull(),
    at: timestamp("at").notNull().defaultNow(),
  },
  (table) => [
    index("federation_audit_server_idx").on(table.linkedServerId, table.at),
    index("federation_audit_same_event_idx").on(table.sameEventKey, table.at),
  ],
);

const playRecord = pgTable(
  "play_record",
  {
    id: text("id").primaryKey(),
    at: timestamp("at").notNull().defaultNow(),
    profileId: text("profileId").references(() => viewerProfile.id, { onDelete: "set null" }),
    mediaItemId: text("mediaItemId")
      .notNull()
      .references(() => mediaItem.id, { onDelete: "cascade" }),
    mode: text("mode").notNull(),
    reasons: jsonb("reasons").$type<string[]>().notNull(),
    client: text("client"),
  },
  (table) => [
    index("play_record_at_idx").on(table.at),
    index("play_record_item_idx").on(table.mediaItemId),
  ],
);

const auditEntry = pgTable(
  "audit_entry",
  {
    id: text("id").primaryKey(),
    at: timestamp("at").notNull().defaultNow(),
    actorId: text("actorId").references(() => user.id, { onDelete: "set null" }),
    actorName: text("actorName").notNull(),
    action: text("action").notNull(),
    target: text("target"),
    detail: jsonb("detail").$type<Record<string, string>>(),
    address: text("address"),
    userAgent: text("userAgent"),
  },
  (table) => [
    index("audit_entry_at_idx").on(table.at),
    index("audit_entry_action_idx").on(table.action, table.at),
    index("audit_entry_actor_idx").on(table.actorId, table.at),
  ],
);

const notification = pgTable(
  "notification",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    profileId: text("profileId").references(() => viewerProfile.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    title: jsonb("title").$type<Message>().notNull(),
    body: jsonb("body").$type<Message>().notNull(),
    link: text("link"),
    picture: jsonb("picture").$type<NotificationPicture>(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    readAt: timestamp("readAt"),
  },
  (table) => [
    index("notification_unread_idx").on(table.userId, table.readAt),
    index("notification_recent_idx").on(table.userId, table.createdAt),
  ],
);

const notificationPreference = pgTable(
  "notification_preference",
  {
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    inApp: boolean("inApp").notNull().default(true),
    push: boolean("push").notNull().default(false),
  },
  (table) => [primaryKey({ columns: [table.userId, table.event] })],
);

const pushSubscription = pgTable(
  "push_subscription",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("push_subscription_endpoint_idx").on(table.endpoint),
    index("push_subscription_user_idx").on(table.userId),
  ],
);

const phonePush = pgTable(
  "phone_push",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    profileId: text("profileId").references(() => viewerProfile.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(),
    token: text("token").notNull(),
    environment: text("environment").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("phone_push_token_idx").on(table.token),
    index("phone_push_user_idx").on(table.userId),
  ],
);

const role = pgTable(
  "role",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    position: integer("position").notNull().default(0),
    color: text("color"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [uniqueIndex("role_name_idx").on(table.name)],
);

const rolePermission = pgTable(
  "role_permission",
  {
    roleId: text("roleId")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permission] })],
);

const userRole = pgTable(
  "user_role",
  {
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    roleId: text("roleId")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
    grantedAt: timestamp("grantedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.roleId] }),
    index("user_role_role_idx").on(table.roleId),
  ],
);

const userPermissionOverride = pgTable(
  "user_permission_override",
  {
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
    effect: text("effect").notNull(),
    grantedAt: timestamp("grantedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.permission] })],
);

const userProfile = pgTable("user_profile", {
  userId: text("userId")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  displayName: text("displayName"),
  colour: text("colour"),
  avatarStyle: text("avatarStyle"),
  avatarSeed: text("avatarSeed"),
  photoPath: text("photoPath"),
  photoFrame: jsonb("photoFrame").$type<PhotoFrame>(),
  avatarOnColour: boolean("avatarOnColour"),
  wayInId: text("wayInId").unique(),
  onboardedAt: timestamp("onboardedAt"),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
});

const pluginInstallation = pgTable("plugin_installation", {
  id: text("id").primaryKey(),
  version: text("version").notNull(),
  trust: text("trust").notNull(),
  manifest: jsonb("manifest").notNull(),
  package: text("package").notNull(),
  sha256: text("sha256").notNull(),
  isEnabled: boolean("isEnabled").notNull().default(true),
  settings: jsonb("settings").notNull().default({}),
  installedBy: text("installedBy").references(() => user.id, { onDelete: "set null" }),
  installedAt: timestamp("installedAt").notNull().defaultNow(),
  updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  problem: jsonb("problem").$type<Message>(),
});

const pluginStorage = pgTable(
  "plugin_storage",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    bytes: integer("bytes").notNull(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.key] })],
);

const pluginPrevious = pgTable("plugin_previous", {
  pluginId: text("pluginId")
    .primaryKey()
    .references(() => pluginInstallation.id, { onDelete: "cascade" }),
  version: text("version").notNull(),
  trust: text("trust").notNull(),
  manifest: jsonb("manifest").notNull(),
  package: text("package").notNull(),
  sha256: text("sha256").notNull(),
  storage: jsonb("storage").notNull(),
  settings: jsonb("settings"),
  keptAt: timestamp("keptAt").notNull().defaultNow(),
});

const pluginPreviousStorage = pgTable(
  "plugin_previous_storage",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    bytes: integer("bytes").notNull(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.key] })],
);

const pluginHook = pgTable(
  "plugin_hook",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    hookId: text("hookId").notNull(),
    secret: text("secret").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.hookId] })],
);

const pluginConnection = pgTable(
  "plugin_connection",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    accessToken: text("accessToken").notNull(),
    refreshToken: text("refreshToken"),
    expiresAt: timestamp("expiresAt"),
    account: text("account"),
    connectedAt: timestamp("connectedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.profileId, table.provider] })],
);

const pluginCredential = pgTable(
  "plugin_credential",
  {
    id: text("id").primaryKey(),
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    login: text("login").notNull(),
    label: text("label").notNull(),
    secretHash: text("secretHash").notNull(),
    sealedSecret: text("sealedSecret").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    lastUsedAt: timestamp("lastUsedAt"),
  },
  (table) => [
    uniqueIndex("plugin_credential_login_idx").on(table.pluginId, table.login),
    uniqueIndex("plugin_credential_secret_idx").on(table.secretHash),
    index("plugin_credential_profile_idx").on(table.profileId),
  ],
);

const pluginSecret = pgTable(
  "plugin_secret",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: text("value").notNull(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.profileId, table.key] })],
);

const pluginProfile = pgTable(
  "plugin_profile",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    firstUsedAt: timestamp("firstUsedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.profileId] })],
);

const pluginHomeRow = pgTable(
  "plugin_home_row",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    rowId: text("rowId").notNull(),
    chosenAt: timestamp("chosenAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.profileId, table.rowId] })],
);

const pluginKeptFromChild = pgTable(
  "plugin_kept_from_child",
  {
    pluginId: text("pluginId")
      .notNull()
      .references(() => pluginInstallation.id, { onDelete: "cascade" }),
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    turnedOffAt: timestamp("turnedOffAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.pluginId, table.profileId] })],
);

const collection = pgTable(
  "collection",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    artworkPath: text("artworkPath"),
    artworkFrame: jsonb("artworkFrame").$type<PhotoFrame>(),
    isOrdered: boolean("isOrdered").notNull().default(false),
    createdBy: text("createdBy").references(() => user.id, { onDelete: "set null" }),
    profileId: text("profileId").references(() => viewerProfile.id, { onDelete: "cascade" }),
    isShared: boolean("isShared").notNull().default(false),
    rules: jsonb("rules").$type<TitleRules>(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [index("collection_owner_idx").on(table.profileId)],
);

const collectionEntry = pgTable(
  "collection_entry",
  {
    id: text("id").primaryKey(),
    collectionId: text("collectionId")
      .notNull()
      .references(() => collection.id, { onDelete: "cascade" }),
    mediaItemId: text("mediaItemId").references(() => mediaItem.id, { onDelete: "cascade" }),
    seriesId: text("seriesId").references(() => series.id, { onDelete: "cascade" }),
    position: doublePrecision("position").notNull(),
    addedAt: timestamp("addedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("collection_entry_item_idx")
      .on(table.collectionId, table.mediaItemId)
      .where(sql`${table.mediaItemId} is not null`),
    uniqueIndex("collection_entry_series_idx")
      .on(table.collectionId, table.seriesId)
      .where(sql`${table.seriesId} is not null`),
    index("collection_entry_order_idx").on(table.collectionId, table.position),
    index("collection_entry_media_item_idx").on(table.mediaItemId),
    index("collection_entry_series_id_idx").on(table.seriesId),
    check(
      "collection_entry_one_subject",
      sql`num_nonnulls(${table.mediaItemId}, ${table.seriesId}) = 1`,
    ),
  ],
);

const accountSetupLink = pgTable(
  "account_setup_link",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tokenHash: text("tokenHash").notNull().unique(),
    expiresAt: timestamp("expiresAt").notNull(),
    usedAt: timestamp("usedAt"),
    revokedAt: timestamp("revokedAt"),
    createdBy: text("createdBy").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [index("account_setup_link_user_idx").on(table.userId)],
);

const emailSend = pgTable(
  "email_send",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    recipient: text("recipient").notNull(),
    idempotencyKey: text("idempotencyKey").notNull().unique(),
    state: text("state").notNull(),
    failure: jsonb("failure").$type<Message>(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => [
    index("email_send_recent_idx").on(table.createdAt),
    check("email_send_state", sql`${table.state} in ('sent', 'failed')`),
  ],
);

const importSource = pgTable(
  "import_source",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    token: text("token").notNull(),
    details: jsonb("details").notNull().default({}),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    check(
      "import_source_kind",
      sql`${table.kind} in ('jellyfin', 'emby', 'plex', 'radarr', 'sonarr', 'lidarr', 'prowlarr', 'overseerr', 'jellyseerr')`,
    ),
  ],
);

const importRun = pgTable(
  "import_run",
  {
    id: text("id").primaryKey(),
    sourceId: text("sourceId")
      .notNull()
      .references(() => importSource.id, { onDelete: "cascade" }),
    state: text("state").notNull().default("planning"),
    options: jsonb("options").notNull().default({}),
    cursor: jsonb("cursor"),
    report: jsonb("report"),
    failure: jsonb("failure").$type<Message>(),
    jobId: text("jobId"),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    startedAt: timestamp("startedAt"),
    finishedAt: timestamp("finishedAt"),
  },
  (table) => [
    index("import_run_source_idx").on(table.sourceId, table.createdAt),
    index("import_run_state_idx").on(table.state),
    check(
      "import_run_state",
      sql`${table.state} in ('planning', 'planned', 'importing', 'completed', 'failed', 'cancelled')`,
    ),
  ],
);

const importLink = pgTable(
  "import_link",
  {
    id: text("id").primaryKey(),
    sourceId: text("sourceId")
      .notNull()
      .references(() => importSource.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    sourceKey: text("sourceKey").notNull(),
    valenceId: text("valenceId").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("import_link_key_idx").on(table.sourceId, table.kind, table.sourceKey),
    index("import_link_valence_idx").on(table.kind, table.valenceId),
  ],
);

const authSchema = {
  user,
  session,
  account,
  verification,
  twoFactor,
  passkey,
  deviceCode,
  jwks,
  apikey,
};

const valenceSchema = { userProfile, viewerProfile, serverSetting, library, mediaItem };

const liveSource = pgTable("live_source", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  kind: text("kind").notNull(),
  address: text("address"),
  guideUrl: text("guideUrl"),
  logoUrl: text("logoUrl"),
  playlist: text("playlist"),
  channelCount: integer("channelCount").notNull().default(0),
  refreshedAt: timestamp("refreshedAt"),
  problem: jsonb("problem").$type<Message>(),
  xtream: jsonb("xtream").$type<XtreamSettings>(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
});

const liveChannel = pgTable(
  "live_channel",
  {
    id: text("id").primaryKey(),
    sourceId: text("sourceId")
      .notNull()
      .references(() => liveSource.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    number: text("number"),
    name: text("name").notNull(),
    groupName: text("groupName"),
    logoUrl: text("logoUrl"),
    guideId: text("guideId"),
    streamUrl: text("streamUrl").notNull(),
    userAgent: text("userAgent"),
    referrer: text("referrer"),
    health: text("health"),
    route: text("route"),
    checkedAt: timestamp("checkedAt"),
    adult: boolean("adult").notNull().default(false),
    archiveDays: integer("archiveDays"),
  },
  (table) => [index("live_channel_source_idx").on(table.sourceId, table.position)],
);

const liveProgramme = pgTable(
  "live_programme",
  {
    id: text("id").primaryKey(),
    sourceId: text("sourceId")
      .notNull()
      .references(() => liveSource.id, { onDelete: "cascade" }),
    guideId: text("guideId").notNull(),
    startsAt: timestamp("startsAt").notNull(),
    endsAt: timestamp("endsAt").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    description: text("description"),
    category: text("category"),
  },
  (table) => [
    index("live_programme_channel_idx").on(table.sourceId, table.guideId, table.startsAt),
    index("live_programme_ends_idx").on(table.endsAt),
  ],
);

const liveFavourite = pgTable(
  "live_favourite",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    channelId: text("channelId")
      .notNull()
      .references(() => liveChannel.id, { onDelete: "cascade" }),
    keptAt: timestamp("keptAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.channelId] })],
);

const radioStation = pgTable(
  "radio_station",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    stationKey: text("stationKey").notNull(),
    name: text("name").notNull(),
    streamUrl: text("streamUrl").notNull(),
    logoUrl: text("logoUrl"),
    country: text("country"),
    tags: text("tags").notNull(),
    isFavourite: boolean("isFavourite").notNull().default(false),
    isOwn: boolean("isOwn").notNull().default(false),
    playedAt: timestamp("playedAt"),
    keptAt: timestamp("keptAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.stationKey] }),
    index("radio_station_played_idx").on(table.profileId, table.playedAt),
  ],
);

const podcastFollow = pgTable(
  "podcast_follow",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    showKey: text("showKey").notNull(),
    feedUrl: text("feedUrl").notNull(),
    title: text("title").notNull(),
    author: text("author"),
    artworkUrl: text("artworkUrl"),
    followedAt: timestamp("followedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.showKey] })],
);

const podcastProgress = pgTable(
  "podcast_progress",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    episodeKey: text("episodeKey").notNull(),
    showKey: text("showKey").notNull(),
    positionSeconds: integer("positionSeconds").notNull().default(0),
    durationSeconds: integer("durationSeconds").notNull().default(0),
    isFinished: boolean("isFinished").notNull().default(false),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.episodeKey] }),
    index("podcast_progress_show_idx").on(table.profileId, table.showKey),
  ],
);

const playlistImport = pgTable("playlist_import", {
  playlistId: text("playlistId")
    .primaryKey()
    .references(() => playlist.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  syncedAt: timestamp("syncedAt").notNull().defaultNow(),
  isFollowed: boolean("isFollowed").notNull().default(true),
});

const audiobookFollow = pgTable(
  "audiobook_follow",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    followedAt: timestamp("followedAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.kind, table.key] })],
);

const audiobookHidden = pgTable(
  "audiobook_hidden",
  {
    profileId: text("profileId")
      .notNull()
      .references(() => viewerProfile.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    hiddenAt: timestamp("hiddenAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.kind, table.key] })],
);

const audiobookSeriesSeen = pgTable(
  "audiobook_series_seen",
  {
    seriesAsin: text("seriesAsin").notNull(),
    asin: text("asin").notNull(),
    releaseDate: text("releaseDate"),
    seenAt: timestamp("seenAt").notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.seriesAsin, table.asin] })],
);

export {
  audiobookFollow,
  audiobookHidden,
  audiobookSeriesSeen,
  playlistImport,
  radioStation,
  podcastFollow,
  podcastProgress,
  streamedChoice,
  sessionProfile,
  apiKeyProfile,
  profileLibraryBlock,
  profileAgeCeiling,
  profileTitleException,
  profileScreenTime,
  screenTimeDay,
  calendarFeed,
  pluginInstallation,
  pluginStorage,
  pluginPrevious,
  pluginPreviousStorage,
  pluginHook,
  pluginConnection,
  pluginCredential,
  pluginProfile,
  pluginHomeRow,
  pluginKeptFromChild,
  pluginSecret,
  accountActivity,
  watchHistory,
  watchTally,
  series,
  authSchema,
  valenceSchema,
  library,
  mediaLeftOut,
  mediaOnScreen,
  mediaOverride,
  mediaPreviewOverride,
  mediaArtworkChoice,
  wordRule,
  extraChoice,
  episodePin,
  seasonSource,
  versionChoice,
  mediaOrigin,
  titleEdit,
  titleChange,
  mediaItem,
  titleLikeness,
  mediaPart,
  mediaRendition,
  mediaSegment,
  reencodeRequest,
  preTranscodeRefusal,
  mediaItemJob,
  jobTrigger,
  webhookSubscription,
  webhookDelivery,
  federationAudit,
  playRecord,
  auditEntry,
  linkDecline,
  linkGrant,
  linkInvite,
  linkedServer,
  remotePerson,
  notification,
  notificationPreference,
  pushSubscription,
  phonePush,
  watchProgress,
  continueWatchingDismissal,
  favourite,
  recentSearch,
  liveChannel,
  liveFavourite,
  liveProgramme,
  liveSource,
  preparedDownload,
  downloadHolding,
  share,
  shareVisit,
  logRecord,
  jobRun,
  jobRunIssue,
  queuedJob,
  jobSchedule,
  resourceSample,
  rating,
  hidden,
  libraryBlock,
  ageCeiling,
  ageException,
  user,
  session,
  deviceName,
  account,
  verification,
  twoFactor,
  passkey,
  deviceCode,
  jwks,
  serverSetting,
  uploadSession,
  apikey,
  userProfile,
  viewerProfile,
  role,
  rolePermission,
  userRole,
  userPermissionOverride,
  book,
  bookChapter,
  readingProgress,
  readingBookmark,
  listeningProgress,
  musicArtist,
  musicArtistAlias,
  musicAlbum,
  musicTrack,
  musicTrackArtist,
  favouriteArtist,
  musicPreference,
  homePreference,
  bookStanding,
  liveGuideOffset,
  songLink,
  radioIcon,
  musicPlay,
  musicPlayedFrom,
  playlistFiling,
  playlistFolder,
  playlist,
  playlistEntry,
  collection,
  collectionEntry,
  accountSetupLink,
  emailSend,
  importSource,
  importRun,
  importLink,
};
