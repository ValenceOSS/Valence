import { z } from "@hono/zod-openapi";
import { createBookDetails } from "@ValenceServer/books/about/createBookDetails";
import { readAudibleAbout } from "@ValenceServer/books/about/readAudibleAbout";
import { readHardcoverAbout } from "@ValenceServer/books/about/readHardcoverAbout";
import { bookAsTitle } from "@ValenceServer/requests/catalogue/discoverShelves";
import { createBookIdResolver } from "@ValenceServer/books/about/createBookIdResolver";
import { readHardcoverName } from "@ValenceServer/books/about/readHardcoverName";
import { readAudibleMatches } from "@ValenceServer/books/matching/readAudibleMatches";
import type { BookAboutFound } from "@ValenceServer/books/about/BookAboutFound";
import type { AudibleMarket } from "@ValenceServer/books/discover/audibleMarketOf";
import { audibleMarketOf } from "@ValenceServer/books/discover/audibleMarketOf";
import { checkFollowedSeries } from "@ValenceServer/books/discover/checkFollowedSeries";
import { createDatabaseAudiobookPreferenceStore } from "@ValenceServer/books/discover/createDatabaseAudiobookPreferenceStore";
import { createPacedFetch } from "@ValenceServer/books/discover/createPacedFetch";
import { readHardcoverTrending } from "@ValenceServer/books/discover/readHardcoverTrending";
import type { OpenLibraryBook } from "@ValenceServer/requests/openLibrary/OpenLibraryBook";
import { bookKeyOf } from "@ValenceServer/books/discover/bookKeyOf";
import { isSameBook } from "@ValenceServer/books/discover/isSameBook";
import { createAudiobookDiscovery } from "@ValenceServer/books/discover/createAudiobookDiscovery";
import { readAudibleBooks } from "@ValenceServer/books/discover/readAudibleBooks";
import { readAudibleSeriesBooks } from "@ValenceServer/books/discover/readAudibleSeriesBooks";
import { readAudibleSimilar } from "@ValenceServer/books/discover/readAudibleSimilar";
import type { AudibleBook } from "@ValenceServer/books/discover/AudibleBook";
import type { AudiobookDiscoveryService } from "@ValenceServer/books/discover/AudiobookDiscoveryService";
import type { AudiobookDiscovery } from "@ValenceContracts/schemas/AudiobookDiscovery";
import type { ImportedList } from "@ValenceServer/playlists/import/ImportedSong";
import { createPlaylistImports } from "@ValenceServer/playlists/import/createPlaylistImports";
import { createDatabasePlaylistImportStore } from "@ValenceServer/playlists/import/createDatabasePlaylistImportStore";
import { readLastFmTracks } from "@ValenceServer/playlists/import/readLastFmTracks";
import { readListenBrainzPlaylist } from "@ValenceServer/playlists/import/readListenBrainzPlaylist";
import { readListenBrainzPlaylists } from "@ValenceServer/playlists/import/readListenBrainzPlaylists";
import { readPlaylistFile } from "@ValenceServer/playlists/import/readPlaylistFile";
import { readSpotifyPlaylist } from "@ValenceServer/playlists/import/readSpotifyPlaylist";
import { readYouTubePlaylist } from "@ValenceServer/playlists/import/readYouTubePlaylist";
import { createDatabasePodcastStore } from "@ValenceServer/podcasts/createDatabasePodcastStore";
import { createPodcasts } from "@ValenceServer/podcasts/createPodcasts";
import {
  lookupApplePodcast,
  readApplePodcastChart,
  searchApplePodcasts,
} from "@ValenceServer/podcasts/readApplePodcasts";
import { readPodcastFeed } from "@ValenceServer/podcasts/readPodcastFeed";
import type { PodcastFeed } from "@ValenceServer/podcasts/readPodcastFeed";
import type { PodcastShow } from "@ValenceContracts/schemas/Podcast";
import { createPublicOnlyFetch } from "@ValenceServer/live/createPublicOnlyFetch";
import { createAudiobookCatalogue } from "@ValenceServer/books/matching/createAudiobookCatalogue";
import { createDatabaseRadioStore } from "@ValenceServer/radio/createDatabaseRadioStore";
import { createRadioRelay } from "@ValenceServer/radio/createRadioRelay";
import { readRadioBrowse } from "@ValenceServer/radio/readRadioBrowse";
import { readRadioBrowser } from "@ValenceServer/radio/readRadioBrowser";
import type { RadioOptions } from "@ValenceServer/radio/RadioOptions";
import type { RadioBrowse, RadioStation } from "@ValenceContracts/schemas/RadioStation";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { createDatabaseBookStandings } from "@ValenceServer/books/standings/createDatabaseBookStandings";
import { hasMusicLibrary } from "@ValenceServer/music/hasMusicLibrary";
import { createDatabaseMusicPreferences } from "@ValenceServer/music/preferences/createDatabaseMusicPreferences";
import { discographyOf } from "@ValenceServer/music/discography/discographyOf";
import { readAheadAtOnce } from "@ValenceServer/music/web/readAheadAtOnce";
import type { ArtistDiscography } from "@ValenceContracts/schemas/ArtistDiscography";
import { findNamedOnMusicBrainz } from "@ValenceServer/requests/musicBrainz/findNamedOnMusicBrainz";
import { APPLE_ID_PREFIX } from "@ValenceServer/requests/apple/APPLE_ID_PREFIX";
import { createAlbumWarmer } from "@ValenceServer/music/warming/createAlbumWarmer";
import { createAppleTold } from "@ValenceServer/music/web/apple/createAppleTold";
import { createDiskAnswers } from "@ValenceServer/sources/createDiskAnswers";
import { MusicChartsSchema } from "@ValenceServer/requests/catalogue/MusicChartsSchema";
import { readAppleChart } from "@ValenceServer/requests/apple/readAppleChart";
import { readDeezerPlaylistSongs } from "@ValenceServer/music/web/deezer/readDeezerPlaylistSongs";
import { readDeezerPlaylist } from "@ValenceServer/music/web/deezer/readDeezerPlaylist";
import { readApplePlaylist } from "@ValenceServer/music/web/apple/readApplePlaylist";
import { readAppleEditorsShelves } from "@ValenceServer/music/web/apple/readAppleEditorsShelves";
import { readDeezerEditorsShelf } from "@ValenceServer/music/web/deezer/readDeezerEditorsShelf";
import { createEditorsShelves } from "@ValenceServer/music/editors/createEditorsShelves";
import { createEditorsShelvesFile } from "@ValenceServer/music/editors/createEditorsShelvesFile";
import { leadArtistsOf } from "@ValenceServer/music/editors/leadArtistsOf";
import { createFlagCovers } from "@ValenceServer/music/editors/createFlagCovers";
import { createCityPictures } from "@ValenceServer/music/editors/createCityPictures";
import { readLastFmSimilarArtists } from "@ValenceServer/music/web/lastFm/readLastFmSimilarArtists";
import { findAppleOnMusicBrainz } from "@ValenceServer/requests/apple/findAppleOnMusicBrainz";
import { readAppleCharts } from "@ValenceServer/requests/apple/readAppleCharts";
import type { MusicCharts } from "@ValenceServer/requests/catalogue/MusicCharts";
import { matchFreshReleases } from "@ValenceServer/requests/catalogue/matchFreshReleases";
import { readFreshReleases } from "@ValenceServer/requests/listenBrainz/readFreshReleases";
import { buildSuggestedMixes } from "@ValenceServer/music/mixes/buildSuggestedMixes";
import { findDeezerArtist } from "@ValenceServer/music/web/deezer/findDeezerArtist";
import { readDeezerAlbumSongs } from "@ValenceServer/music/web/deezer/readDeezerAlbumSongs";
import { readDeezerRelatedArtists } from "@ValenceServer/music/web/deezer/readDeezerRelatedArtists";
import { readDeezerTopSongs } from "@ValenceServer/music/web/deezer/readDeezerTopSongs";
import { findMusicReleases } from "@ValenceServer/requests/catalogue/findMusicReleases";
import type { FoundRelease } from "@ValenceServer/requests/catalogue/FoundRelease";
import { findArtistOnMusicBrainz } from "@ValenceServer/music/web/findArtistOnMusicBrainz";
import { createDatabaseMediaOriginStore } from "@ValenceServer/origins/createDatabaseMediaOriginStore";
import { createSetupCode } from "@ValenceServer/setup/createSetupCode";
import { createSetupCodeNotice } from "@ValenceServer/setup/createSetupCodeNotice";
import { setupCodePath } from "@ValenceServer/setup/setupCodePath";
import { auditExpiry } from "@ValenceServer/audit/auditExpiry";
import { createFanartProvider } from "@ValenceServer/fanart/createFanartProvider";
import { createNfoWriter } from "@ValenceServer/nfo/createNfoWriter";
import { readLocalPicture } from "@ValenceServer/library/readLocalPicture";
import { BrandSettingsSchema, NO_BRAND } from "@ValenceContracts/schemas/Brand";
import { readLibraryLocks } from "@ValenceServer/locks/readLibraryLocks";
import { createDatabaseViewingState } from "@ValenceServer/plugins/host/createDatabaseViewingState";
import { measurePictureFraming } from "@ValenceServer/requests/trailers/measurePictureFraming";
import { createTrailerAddresses } from "@ValenceServer/requests/trailers/createTrailerAddresses";
import { askYtDlp } from "@ValenceServer/requests/trailers/askYtDlp";
import { withJoinedInputs } from "@ValenceServer/transcoder/withJoinedInputs";
import { createPartsOf } from "@ValenceServer/library/createPartsOf";
import { createPartsOfMany } from "@ValenceServer/library/createPartsOfMany";
import { isStillThere } from "@ValenceServer/visibility/isStillThere";
import { createTitleExclusion } from "@ValenceServer/metadata/createTitleExclusion";
import { isFileThere } from "@ValenceServer/visibility/isFileThere";
import { isNotExcluded } from "@ValenceServer/visibility/isNotExcluded";
import { createFilePictureStore } from "@ValenceServer/pictures/createFilePictureStore";
import { brandLogoAddress } from "@ValenceServer/brand/brandLogoAddress";
import { BRAND_LOGO_LIMITS } from "@ValenceServer/brand/BRAND_LOGO_LIMITS";
import { selectEncoder } from "@ValenceCore/functions/selectEncoder";
import { readPlacement } from "@ValenceServer/transcoder/readPlacement";
import { sendPlacement } from "@ValenceServer/transcoder/sendPlacement";
import { VideoChapterListSchema } from "@ValenceContracts/schemas/VideoChapter";
import { createFetchedSubtitleStore } from "@ValenceServer/subtitles/finding/createFetchedSubtitleStore";
import { createFetchedSubtitleService } from "@ValenceServer/subtitles/finding/createFetchedSubtitleService";
import { createSubtitleFinder } from "@ValenceServer/subtitles/finding/createSubtitleFinder";
import {
  SUBTITLE_DEFAULTS,
  SubtitleSettingsSchema,
} from "@ValenceContracts/schemas/SubtitleSettings";
import { createSubtitleSweep } from "@ValenceServer/subtitles/finding/createSubtitleSweep";
import { checkServerVersion } from "@ValenceDatabase/checkServerVersion";
import { SEERR_DEFAULTS } from "@ValenceContracts/schemas/SeerrLink";
import { MUSICBRAINZ_SERVER_DEFAULTS } from "@ValenceContracts/schemas/MusicBrainzServer";
import type { MusicBrainzServer } from "@ValenceContracts/schemas/MusicBrainzServer";
import { rememberFor } from "@ValenceServer/smart/rememberFor";
import { musicBrainzReachability } from "@ValenceServer/music/web/musicBrainzReachability";
import { EMAIL_DEFAULTS } from "@ValenceContracts/schemas/EmailSettings";
import {
  DEFAULT_RELEASE_TYPES,
  RequestCatalogueSchema,
} from "@ValenceContracts/schemas/MediaRequest";
import { LINK_SETTINGS_DEFAULTS } from "@ValenceServer/linking/LinkSettings";
import { CHAPTER_SETTINGS_DEFAULTS } from "@ValenceContracts/schemas/ChapterSettings";
import { PRE_ROLL_DEFAULTS } from "@ValenceContracts/schemas/PreRollSettings";
import { databaseConnectionOf } from "@ValenceDatabase/databaseConnectionOf";
import { checkDialect } from "@ValenceDatabase/checkDialect";
import { followUpReading } from "@ValenceServer/library/followUpReading";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { MessageError } from "@ValenceI18n/MessageError";
import { t } from "@ValenceI18n/t";
import { docsFor } from "@ValenceCore/functions/docsFor";
import { fileURLToPath } from "node:url";
import { dirname, isAbsolute, join, relative } from "node:path";
import { randomUUID } from "node:crypto";
import { createTitleEditStore } from "@ValenceServer/metadata/createTitleEditStore";
import { createTitleListService } from "@ValenceServer/metadata/createTitleListService";
import { createBulkTitleEditor } from "@ValenceServer/metadata/createBulkTitleEditor";
import { createOrphanedEdits } from "@ValenceServer/metadata/createOrphanedEdits";
import { findCandidates } from "@ValenceServer/metadata/findCandidates";
import { createTitleMetadataService } from "@ValenceServer/metadata/createTitleMetadataService";
import { seasonSourcesOfFile } from "@ValenceServer/library/seasonSourcesOfFile";
import { createDatabaseHeldSeasonMatches } from "@ValenceServer/requests/seasonMatches/createDatabaseHeldSeasonMatches";
import { outlivedSeasonMatches } from "@ValenceServer/requests/seasonMatches/outlivedSeasonMatches";
import { existsSync, readFileSync } from "node:fs";
import { arch, cpus, platform, release, totalmem } from "node:os";
import { mkdir, readdir, readFile, rm, stat, unlink, utimes, writeFile } from "node:fs/promises";
import { createRetryWhileChanging } from "@ValenceServer/library/createRetryWhileChanging";
import { serve } from "@hono/node-server";
import { KEEPS_IDLE_CONNECTIONS_MS } from "@ValenceServer/web/KEEPS_IDLE_CONNECTIONS_MS";
import { createNodeWebSocket } from "@hono/node-ws";
import { serveStatic } from "@hono/node-server/serve-static";
import { keepForAsLongAsItShould } from "@ValenceServer/web/keepForAsLongAsItShould";
import { serveTheTvLayout } from "@ValenceServer/web/serveTheTvLayout";
import { offerTheIphoneApp } from "@ValenceServer/web/offerTheIphoneApp";
import { refuseUnknownAddresses } from "@ValenceServer/api/refuseUnknownAddresses";
import { isAppAddress } from "@ValenceServer/web/isAppAddress";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { countAffected } from "@ValenceDatabase/countAffected";
import { insertUnlessPresent } from "@ValenceDatabase/insertUnlessPresent";
import { createApp } from "@ValenceServer/App";
import { announceOnTheNetwork } from "@ValenceServer/discovery/announceOnTheNetwork";
import { finishBeforeExit } from "@ValenceServer/finishBeforeExit";
import { createRealtimeRegistry } from "@ValenceServer/realtime/createRealtimeRegistry";
import { createSignedInSockets } from "@ValenceServer/realtime/createSignedInSockets";
import { createRealtimeHandler } from "@ValenceServer/realtime/createRealtimeHandler";
import { createRealtimeClock } from "@ValenceServer/realtime/createRealtimeClock";
import { createProgressThrottle } from "@ValenceServer/jobs/createProgressThrottle";
import { createEntitlements } from "@ValenceServer/realtime/createEntitlements";
import { watchPermissionChanges } from "@ValenceServer/realtime/watchPermissionChanges";
import { relayMonitor } from "@ValenceServer/realtime/relayMonitor";
import { relayDownloads } from "@ValenceServer/requests/relayDownloads";
import { relayPluginCalls } from "@ValenceServer/requests/relayPluginCalls";
import { readDevHosts } from "@ValenceCore/network/readDevHosts";
import { createDatabaseStreamedFilms } from "@ValenceServer/streamSources/createDatabaseStreamedFilms";
import { createStreamedLinks } from "@ValenceServer/streamSources/createStreamedLinks";
import { createStreamService } from "@ValenceServer/streamSources/createStreamService";
import { createStreamOffers } from "@ValenceServer/streamSources/createStreamOffers";
import { foldStreamedFilms } from "@ValenceServer/streamSources/foldStreamedFilms";
import { withStreamedInputs } from "@ValenceServer/streamSources/withStreamedInputs";

import { notStreamed } from "@ValenceServer/visibility/notStreamed";
import { heldOnThisServer } from "@ValenceServer/visibility/heldOnThisServer";
import { readStreamedPath } from "@ValenceServer/streamSources/readStreamedPath";
import { answerPluginCall } from "@ValenceServer/plugins/downloadClients/answerPluginCall";
import { createPartyRegistry } from "@ValenceServer/parties/createPartyRegistry";
import { mayInviteTo } from "@ValenceServer/parties/mayInviteTo";
import { titleAnInvitationMayName } from "@ValenceServer/parties/titleAnInvitationMayName";
import { ADMINISTRATOR } from "@ValenceContracts/schemas/Permission";
import type { Viewer } from "@ValenceServer/visibility/Viewer";
import { createLogger } from "@ValenceServer/logging/createLogger";
import { createDatabaseLogStore } from "@ValenceServer/logging/createDatabaseLogStore";
import { createJobHistoryStore } from "@ValenceServer/jobs/createJobHistoryStore";
import { createResourceHistoryStore } from "@ValenceServer/logging/createResourceHistoryStore";
import { asJsonLog } from "@ValenceServer/logging/asJsonLog";
import { createLogScope } from "@ValenceServer/logging/createLogScope";
import { captureConsole } from "@ValenceServer/logging/captureConsole";
import type { ConsoleStream } from "@ValenceServer/logging/captureConsole";
import { createConsoleIntake } from "@ValenceServer/logging/createConsoleIntake";
import { createTranscoderIntake } from "@ValenceServer/logging/createTranscoderIntake";
import { withValenceUse } from "@ValenceServer/monitor/withValenceUse";
import { createStreamMeter } from "@ValenceServer/monitor/createStreamMeter";
import { createRateAverage } from "@ValenceServer/monitor/createRateAverage";
import { createRequestsUseWatch } from "@ValenceServer/monitor/createRequestsUseWatch";
import { createCpuMeter } from "@ValenceCore/functions/createCpuMeter";
import { watchForStalls } from "@ValenceServer/monitor/watchForStalls";
import { takeTurns } from "@ValenceServer/monitor/takeTurns";
import { addToGroup } from "@ValenceCore/functions/addToGroup";
import { createJobHealthWatch } from "@ValenceServer/jobs/createJobHealthWatch";
import { labelForQueue } from "@ValenceServer/jobs/labelForQueue";
import { announcesCompletion } from "@ValenceServer/jobs/announcesCompletion";
import { createJobEventLog } from "@ValenceServer/logging/createJobEventLog";
import { traceJobs } from "@ValenceServer/logging/traceJobs";
import { createPresenceService } from "@ValenceServer/presence/PresenceService";
import { certificationAgeOf } from "@ValenceServer/library/certificationAgeOf";
import { mayWatchStreamedFilm } from "@ValenceServer/visibility/mayWatchStreamedFilm";
import type { MediaProbe } from "@ValenceServer/transcoder/TranscoderClient";
import { readSessionOnce } from "@ValenceServer/auth/readSessionOnce";
import { createAuth } from "@ValenceServer/auth/Auth";
import { createAccount } from "@ValenceServer/auth/createAccount";
import { createAccountWithoutPassword } from "@ValenceServer/accounts/createAccountWithoutPassword";
import type { AccountWithoutPasswordRequest } from "@ValenceServer/accounts/createAccountWithoutPassword";
import { createDatabaseSetupLinkService } from "@ValenceServer/accounts/setupLinks/createDatabaseSetupLinkService";
import { createDatabaseChosenProfiles } from "@ValenceServer/profiles/createDatabaseChosenProfiles";
import { readActing } from "@ValenceServer/profiles/acting/readActing";
import { householdNameOf } from "@ValenceServer/household/householdNameOf";
import { askerFieldsOf } from "@ValenceServer/webhooks/askerFieldsOf";
import { narrowToProfile } from "@ValenceServer/profiles/acting/narrowToProfile";
import { createDatabaseProfileLimits } from "@ValenceServer/profiles/limits/createDatabaseProfileLimits";
import { createBucketMounts } from "@ValenceServer/buckets/createBucketMounts";
import { createRcloneMachinery } from "@ValenceServer/buckets/createRcloneMachinery";
import { StoredBucketsSchema } from "@ValenceContracts/schemas/Bucket";
import { placeholderEmailOf } from "@ValenceServer/accounts/placeholderEmailOf";
import { trustedOriginsFor } from "@ValenceServer/auth/trustedOriginsFor";
import type { RealtimeSession } from "@ValenceServer/realtime/createRealtimeHandler";
import { asTheServer } from "@ValenceServer/visibility/asTheServer";
import { createDiscoveredShelves } from "@ValenceServer/requests/catalogue/createDiscoveredShelves";
import { requestableKindsOf } from "@ValenceContracts/functions/requestableKindsOf";
import { createDatabaseHiddenService } from "@ValenceServer/hiding/createDatabaseHiddenService";
import { createDatabaseHomePreferences } from "@ValenceServer/home/createDatabaseHomePreferences";
import { createDatabaseUploadSessions } from "@ValenceServer/uploads/createDatabaseUploadSessions";
import { AUTH_PROVIDER } from "#dialect/AUTH_PROVIDER";
import { createDatabase } from "#dialect/createDatabase";
import { DIALECT } from "#dialect/DIALECT";
import { readDatabaseKind } from "#dialect/readDatabaseKind";
import { createTelemetryService } from "@ValenceServer/telemetry/createTelemetryService";
import { isTelemetryHeldOff } from "@ValenceServer/telemetry/isTelemetryHeldOff";
import { detectInstallMethod } from "@ValenceServer/telemetry/detectInstallMethod";
import { countTelemetryLibrary } from "@ValenceServer/telemetry/countTelemetryLibrary";
import { openLockSession } from "#dialect/openLockSession";
import { migrateDatabase } from "@ValenceServer/db/migrateDatabase";
import { settleTheOwner } from "@ValenceServer/auth/settleTheOwner";
import { movePhotographsOnce } from "@ValenceServer/profiles/movePhotographsOnce";
import { dropPrivatePlaylistsOf } from "@ValenceServer/playlists/dropPrivatePlaylistsOf";
import {
  user,
  account,
  accountActivity,
  calendarFeed,
  pluginCredential,
  passkey,
  library,
  mediaItem,
  mediaArtworkChoice,
  collection,
  playlist,
  playlistImport,
  mediaPart,
  mediaRendition,
  mediaItemJob,
  mediaPreviewOverride,
  userProfile,
  viewerProfile,
  session,
  deviceCode,
  bookChapter,
  musicAlbum,
  musicArtist,
  musicTrack,
  apikey,
  series,
} from "#dialect/Schema";
import { readEnv } from "@ValenceServer/env/Env";
import { readServerVersion } from "@ValenceServer/env/readServerVersion";
import { readImportedAccounts } from "@ValenceServer/arrImport/readImportedAccounts";
import { createDatabaseSettingsStore } from "@ValenceServer/settings/createDatabaseSettingsStore";
import { createDatabaseLinkStore } from "@ValenceServer/linking/createDatabaseLinkStore";
import { createDatabaseLinkSharingStore } from "@ValenceServer/linking/createDatabaseLinkSharingStore";
import { createPeerClient } from "@ValenceServer/linking/createPeerClient";
import { createLinkService } from "@ValenceServer/linking/createLinkService";
import { linkSettingsOf } from "@ValenceServer/linking/linkSettingsOf";
import { createChangeTeller } from "@ValenceServer/linking/createChangeTeller";
import { createLiveTvService } from "@ValenceServer/live/createLiveTvService";
import { createDatabaseLiveTvStore } from "@ValenceServer/live/createDatabaseLiveTvStore";
import { createLiveRelay } from "@ValenceServer/live/createLiveRelay";
import { createLiveRoutes } from "@ValenceServer/live/createLiveRoutes";
import { createIptvOrgCatalogue } from "@ValenceServer/live/createIptvOrgCatalogue";
import type { LiveTvOptions } from "@ValenceServer/live/LiveTvOptions";
import { upgradeFaces } from "@ValenceServer/pictures/upgradeFaces";
import { toneOfFilter } from "@ValenceContracts/functions/toneOfFilter";
import { upgradePictures } from "@ValenceServer/pictures/upgradePictures";
import { CROPS } from "@ValenceServer/pictures/CROPS";
import { forgetRawLocalCopies } from "@ValenceServer/images/forgetRawLocalCopies";
import { isThere } from "@ValenceServer/pictures/isThere";
import { moveFile } from "@ValenceServer/pictures/moveFile";
import { createServerPictures } from "@ValenceServer/linking/createServerPictures";
import { createCatalogueSync } from "@ValenceServer/linking/catalogue/createCatalogueSync";
import { readLinkedAddress } from "@ValenceServer/linking/catalogue/readLinkedAddress";
import { createPersonScope } from "@ValenceServer/linking/content/createPersonScope";
import { createLinkedAsker } from "@ValenceServer/linking/content/createLinkedAsker";
import { createLinkedPlayback } from "@ValenceServer/linking/content/createLinkedPlayback";
import { createLinkedTitleReader } from "@ValenceServer/linking/content/createLinkedTitleReader";
import { readLinkedBytes } from "@ValenceServer/linking/content/readLinkedBytes";
import { createLinkedBooks } from "@ValenceServer/linking/content/createLinkedBooks";
import { createPartyRelayHub } from "@ValenceServer/linking/parties/createPartyRelayHub";
import { createPartyRelayClient } from "@ValenceServer/linking/parties/createPartyRelayClient";
import { PEER_MEMBER } from "@ValenceServer/linking/parties/PEER_MEMBER";
import { LINKED_PARTY } from "@ValenceServer/linking/parties/LINKED_PARTY";
import { localIdOf } from "@ValenceServer/linking/catalogue/localIdOf";
import type { PartyBinding } from "@ValenceServer/parties/handlePartyMessage";
import type { AskedAlong } from "@ValenceContracts/schemas/LinkSharing";
import { createLinkedSubtitleFinder } from "@ValenceServer/linking/content/createLinkedSubtitleFinder";
import { createLinkedSubtitles } from "@ValenceServer/linking/content/createLinkedSubtitles";
import { createLinkedSegments } from "@ValenceServer/linking/content/createLinkedSegments";
import { createLinkedDownloads } from "@ValenceServer/linking/content/createLinkedDownloads";
import { linkedRenditions } from "@ValenceServer/linking/content/linkedRenditions";
import { streamLinkedTrack } from "@ValenceServer/linking/content/streamLinkedTrack";
import { createPeerSubjectReader } from "@ValenceServer/linking/createPeerSubjectReader";
import { createCatalogueReader } from "@ValenceServer/linking/catalogue/createCatalogueReader";
import { createEmailService } from "@ValenceServer/email/createEmailService";
import { createDatabaseEmailSendStore } from "@ValenceServer/email/createDatabaseEmailSendStore";
import { emailPasswordReset } from "@ValenceServer/email/emailPasswordReset";
import { handOverResetLink } from "@ValenceServer/email/handOverResetLink";
import { createPasswordResetRequests } from "@ValenceServer/passwordReset/createPasswordResetRequests";
import { findResetAccount } from "@ValenceServer/passwordReset/findResetAccount";
import { createDatabaseLibraryService } from "@ValenceServer/library/createDatabaseLibraryService";
import { mediaKindOf } from "@ValenceServer/library/mediaKindOf";
import { describeQuality } from "@ValenceServer/library/describeQuality";
import { listeningFor } from "@ValenceServer/music/listeningFor";
import { createBookDevices } from "@ValenceServer/books/createBookDevices";
import { createQueuePerKey } from "@ValenceServer/devices/createQueuePerKey";
import { auditOfAuthRequest } from "@ValenceServer/auth/auditOfAuthRequest";
import { FAILED_SIGN_IN_FOLD_WITHIN_MS } from "@ValenceServer/audit/FAILED_SIGN_IN_FOLD_WITHIN_MS";
import { describeSignInAttempt } from "@ValenceServer/auth/describeSignInAttempt";
import { ARRIVED_TITLES_KEPT } from "@ValenceContracts/schemas/Webhook";
import { summariseArrivals } from "@ValenceServer/events/summariseArrivals";
import type { ScannedItem } from "@ValenceServer/library/scanLibrary";
import type { LibraryKind, ScanResult } from "@ValenceContracts/schemas/Library";
import { isMusicRequest } from "@ValenceContracts/functions/isMusicRequest";
import { askersOf } from "@ValenceContracts/functions/askersOf";
import { askersKeptBelow } from "@ValenceServer/requests/arrivals/askersKeptBelow";
import { askingProfilesOf } from "@ValenceServer/requests/arrivals/askingProfilesOf";
import { createAnimeDescriber } from "@ValenceServer/requests/anime/createAnimeDescriber";
import { createMangaTitles } from "@ValenceServer/requests/anilist/createMangaTitles";
import { createDatabaseJobPauseStore } from "@ValenceServer/jobs/createDatabaseJobPauseStore";
import { untilReachable } from "@ValenceServer/transcoder/untilReachable";
import { createDatabaseLikenessStore } from "@ValenceServer/likeness/createDatabaseLikenessStore";
import { createLikenessService } from "@ValenceServer/likeness/createLikenessService";
import { readWaitingLikeness } from "@ValenceServer/likeness/readWaitingLikeness";
import { measureWaitingLoudness } from "@ValenceServer/music/measureWaitingLoudness";
import { createDatabaseLoudnessStore } from "@ValenceServer/music/createDatabaseLoudnessStore";
import { createDatabaseAnimeIds } from "@ValenceServer/requests/anime/createDatabaseAnimeIds";
import type { CourOrder } from "@ValenceContracts/schemas/Anime";
import { isAllHere } from "@ValenceServer/requests/arrivals/isAllHere";
import { isNewlyAllHere } from "@ValenceServer/requests/arrivals/isNewlyAllHere";
import { catalogueForRequest } from "@ValenceServer/requests/catalogueForRequest";
import { createAnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";
import type { AnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";
import { troubleWatch } from "@ValenceServer/sources/troubleWatch";
import { reportingTrouble } from "@ValenceServer/sources/reportingTrouble";
import { createDatabaseRequestedAlbumStore } from "@ValenceServer/requests/albums/createDatabaseRequestedAlbumStore";
import { tieRequestedAlbum } from "@ValenceServer/requests/albums/tieRequestedAlbum";
import { createDatabaseHeldEpisodes } from "@ValenceServer/requests/arrivals/createDatabaseHeldEpisodes";
import { matchArrivals } from "@ValenceServer/requests/arrivals/matchArrivals";
import { matchDepartures } from "@ValenceServer/requests/arrivals/matchDepartures";
import type { Departure } from "@ValenceServer/requests/arrivals/matchDepartures";
import { matchRematches } from "@ValenceServer/requests/arrivals/matchRematches";
import { createDatabaseLibraryHolds } from "@ValenceServer/requests/arrivals/createDatabaseLibraryHolds";
import { createDatabaseCatalogueLookup } from "@ValenceServer/requests/catalogue/createDatabaseCatalogueLookup";
import { heldMusicOf } from "@ValenceServer/requests/arrivals/heldMusicOf";
import { heldInLibraryOf } from "@ValenceServer/requests/arrivals/heldInLibraryOf";
import { findOnMusicBrainz } from "@ValenceServer/requests/deezer/findOnMusicBrainz";
import type { Discovery } from "@ValenceServer/requests/catalogue/Discovery";
import type { AlbumFacts, CatalogueStudio } from "@ValenceContracts/schemas/CatalogueTitle";
import { AlbumFactsSchema } from "@ValenceContracts/schemas/CatalogueTitle";
import { describeAppleAlbum } from "@ValenceServer/music/web/describeAppleAlbum";
import { describeDeezerAlbum } from "@ValenceServer/music/web/deezer/describeDeezerAlbum";
import type { DeezerAlbumDetail } from "@ValenceServer/music/web/deezer/describeDeezerAlbum";
import { readAlbumFacts } from "@ValenceServer/requests/musicBrainz/readAlbumFacts";
import type { AppleAlbumDetail } from "@ValenceServer/music/web/AppleAlbumDetailSchema";
import { AppleAlbumDetailSchema } from "@ValenceServer/music/web/AppleAlbumDetailSchema";
import { answersUnder } from "@ValenceServer/sources/answersUnder";
import { createSongPreviews } from "@ValenceServer/music/web/createSongPreviews";
import { SongFoundSchema } from "@ValenceServer/music/web/SongFoundSchema";
import type { SongFound } from "@ValenceServer/music/web/SongFoundSchema";
import { answerInTime } from "@ValenceServer/api/answerInTime";
import { AudibleBookSchema } from "@ValenceServer/books/discover/AudibleBookSchema";
import { findArtistBio } from "@ValenceServer/music/web/findArtistBio";
import { appleArtworkAt } from "@ValenceServer/music/web/appleArtworkAt";
import { missingCoverUrl } from "@ValenceServer/music/web/missingCoverUrl";
import { readArtistTopSongs } from "@ValenceServer/music/web/readArtistTopSongs";
import type { ArtistTopSongs } from "@ValenceContracts/schemas/ArtistTopSongs";
import { describeAlbumForRequest } from "@ValenceServer/requests/musicBrainz/describeAlbumForRequest";
import { describeSongForRequest } from "@ValenceServer/requests/musicBrainz/describeSongForRequest";
import { hasTrackPlaces } from "@ValenceServer/requests/musicBrainz/hasTrackPlaces";
import { readAlbumBarcodes } from "@ValenceServer/requests/musicBrainz/readAlbumBarcodes";
import { describeArtistForRequest } from "@ValenceServer/requests/musicBrainz/describeArtistForRequest";
import { findAlbumsOfSongs } from "@ValenceServer/requests/musicBrainz/findAlbumsOfSongs";
import { createMissingAlbumMatcher } from "@ValenceServer/requests/missingAlbums/createMissingAlbumMatcher";
import { searchMusicCatalogue } from "@ValenceServer/requests/musicBrainz/searchMusicCatalogue";
import type { NotificationPicture } from "@ValenceContracts/schemas/Notification";
import type {
  MediaRequest,
  MediaRequestKind,
  MusicCatalogueKind,
  ReleaseType,
  RequestCatalogue,
  Requester,
  VideoRequestKind,
} from "@ValenceContracts/schemas/MediaRequest";
import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { createForwardingWarning } from "@ValenceServer/web/createForwardingWarning";
import { createDatabaseMusicPlays } from "@ValenceServer/music/mixes/createDatabaseMusicPlays";
import { createDatabaseMusicPlayedFrom } from "@ValenceServer/music/recent/createDatabaseMusicPlayedFrom";
import { createDatabasePlaylistFolders } from "@ValenceServer/playlists/folders/createDatabasePlaylistFolders";
import { createMixes } from "@ValenceServer/music/mixes/createMixes";
import { clientAddressOf } from "@ValenceServer/web/clientAddressOf";
import { trustedProxyCheck } from "@ValenceServer/web/trustedProxyCheck";
import { createSessionWatch } from "@ValenceServer/presence/createSessionWatch";
import type { PresenceSession, PresenceViewing } from "@ValenceServer/presence/PresenceService";
import type { Play, PlayWatchers, Reached } from "@ValenceServer/devices/createPlayTracker";
import { playbackEventOf } from "@ValenceServer/plugins/service/playbackEventOf";
import { readSummaries } from "@ValenceServer/library/readSummaries";
import type { PlaybackMoment } from "@ValenceServer/plugins/service/playbackEventOf";
import type { MusicNowPlaying } from "@ValenceContracts/schemas/MusicRemote";
import type { NowListening } from "@ValenceContracts/schemas/BookRemote";
import type { WebhookPayload, WebhookRequest } from "@ValenceContracts/schemas/Webhook";
import { createWebhookRequestReader } from "@ValenceServer/webhooks/createWebhookRequestReader";
import { webhookBrandOf } from "@ValenceServer/webhooks/webhookBrandOf";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

const MEDIA_SERVICE_START_MS = 60_000;

const heldJobs: { untilResumed: () => Promise<void> } = {
  untilResumed: () => Promise.resolve(),
};

const fetchUnheld = globalThis.fetch;

/**
 * Every request the server makes, held first where it is made for a job that is paused — so a
 * paused job holds at its next call out, whatever it calls — and sent at once for anything else.
 *
 * @param input - What to ask for.
 * @param init - How to ask.
 * @returns The answer.
 */
const heldFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  await heldJobs.untilResumed();

  return fetchUnheld(input, init);
};

globalThis.fetch = heldFetch;

type ViewingData = Extract<WebhookPayload, { event: "playback.started" }>["data"];

type SessionData = Extract<WebhookPayload, { event: "session.started" }>["data"];
import { runScanPhases } from "@ValenceServer/library/runScanPhases";
import { withRottenTomatoes } from "@ValenceServer/library/withRottenTomatoes";
import { createCatalogueMetadataProvider } from "@ValenceServer/library/createCatalogueMetadataProvider";
import { createFilenameMetadataProvider } from "@ValenceServer/library/createFilenameMetadataProvider";
import { createMediaFileSystem } from "@ValenceServer/library/createMediaFileSystem";
import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { createTranscoderClient } from "@ValenceServer/transcoder/TranscoderClient";
import { createImageCache } from "@ValenceServer/images/createImageCache";
import { createArtworkNames } from "@ValenceServer/images/createArtworkNames";
import { createDiskUsage } from "@ValenceServer/maintenance/createDiskUsage";
import { measureArtwork } from "@ValenceServer/images/measureArtwork";
import { measureBookPages } from "@ValenceServer/books/measureBookPages";
import { detectLibrarySegments } from "@ValenceServer/segments/detectLibrarySegments";
import { createDatabaseWatchProgressService } from "@ValenceServer/progress/createDatabaseWatchProgressService";
import { createDatabaseFavouriteService } from "@ValenceServer/favourites/createDatabaseFavouriteService";
import { createDatabaseRecentSearchStore } from "@ValenceServer/recentSearches/createDatabaseRecentSearchStore";
import { createDatabaseRatingService } from "@ValenceServer/ratings/createDatabaseRatingService";
import { createPluginMusic } from "@ValenceServer/plugins/host/createPluginMusic";
import { createAppListening } from "@ValenceServer/music/apps/createAppListening";
import { getCookie } from "hono/cookie";
import { createDatabaseShareService } from "@ValenceServer/sharing/createDatabaseShareService";
import { createDatabaseCalendarFeedService } from "@ValenceServer/calendarFeed/createDatabaseCalendarFeedService";
import { guestAtTheDoor } from "@ValenceServer/sharing/guestAtTheDoor";
import { SHARE_COOKIE } from "@ValenceServer/sharing/createShareGate";
import { createShareSessions } from "@ValenceServer/sharing/createShareSessions";
import { createPlaybackSessions } from "@ValenceServer/playback/createPlaybackSessions";
import { createDatabaseSegmentService } from "@ValenceServer/segments/createDatabaseSegmentService";
import { createFingerprintSegmentProvider } from "@ValenceServer/segments/createFingerprintSegmentProvider";
import { createCreditsSegmentProvider } from "@ValenceServer/segments/createCreditsSegmentProvider";
import { createChapterSegmentProvider } from "@ValenceServer/segments/createChapterSegmentProvider";
import { createThreadedAudioMatcher } from "@ValenceServer/segments/createThreadedAudioMatcher";
import { createSidecarSubtitleService } from "@ValenceServer/subtitles/createSidecarSubtitleService";
import { createDatabaseProfileService } from "@ValenceServer/profiles/createDatabaseProfileService";
import { createDatabaseHouseholdService } from "@ValenceServer/household/createDatabaseHouseholdService";
import { createFileSplashscreenStore } from "@ValenceServer/splashscreen/createFileSplashscreenStore";
import { createChapterNamer } from "@ValenceServer/books/createChapterNamer";
import { findChapterNames } from "@ValenceServer/books/findChapterNames";
import { createDatabaseBookService } from "@ValenceServer/books/createDatabaseBookService";
import { ViewerProfileSchema } from "@ValenceContracts/schemas/ViewerProfile";
import { createEmbeddedSubtitleService } from "@ValenceServer/subtitles/createEmbeddedSubtitleService";
import { createLayeredSubtitleService } from "@ValenceServer/subtitles/createLayeredSubtitleService";
import { createGeneratedSubtitleService } from "@ValenceServer/subtitles/createGeneratedSubtitleService";
import { openBookFile } from "@ValenceServer/books/openBookFile";
import { createChapterFinder } from "@ValenceServer/chapters/createChapterFinder";
import { createDatabaseChapterTitles } from "@ValenceServer/chapters/createDatabaseChapterTitles";
import { findOnlineChapters } from "@ValenceServer/chapters/findOnlineChapters";
import { createSubtitleWritingSweep } from "@ValenceServer/subtitles/createSubtitleWritingSweep";
import { reasonOfMediaServiceFailure } from "@ValenceServer/transcoder/reasonOfMediaServiceFailure";
import { createFaceFinder } from "@ValenceServer/onScreen/createFaceFinder";
import { createOnScreenService } from "@ValenceServer/onScreen/createOnScreenService";
import { createOnScreenStore } from "@ValenceServer/onScreen/createOnScreenStore";
import { createOnScreenSweep } from "@ValenceServer/onScreen/createOnScreenSweep";
import { createSongFinder } from "@ValenceServer/onScreen/createSongFinder";
import { findSoundtrack } from "@ValenceServer/onScreen/findSoundtrack";
import { newestTitles } from "@ValenceServer/subtitles/newestTitles";
import { createPlaybackService } from "@ValenceServer/playback/createPlaybackService";
import { createJobQueue } from "@ValenceServer/jobs/createJobQueue";
import { createImportService } from "@ValenceServer/imports/createImportService";
import { createDatabaseImportStore } from "@ValenceServer/imports/createDatabaseImportStore";
import { createAdministratorGrant } from "@ValenceServer/imports/createAdministratorGrant";
import { createImportedAccountBan } from "@ValenceServer/imports/createImportedAccountBan";
import type { FinishedJob, JobProgressEntry } from "@ValenceServer/jobs/createJobQueue";
import {
  READ_CERTIFICATES_AGAIN_JOB,
  SCAN_LIBRARY_JOB,
  REFRESH_CATALOGUE_PLAYLISTS_JOB,
  REDRAW_CHART_COVERS_JOB,
  REBUILD_MIXES_JOB,
  FETCH_MUSIC_ARTWORK_JOB,
  SCAN_REQUEST_FOLDER_JOB,
  ScanRequestFolderJobSchema,
  REFRESH_REQUESTS_JOB,
  READ_ANIME_IDS_JOB,
  CHECK_EDITED_METADATA_JOB,
  READ_LIKENESS_JOB,
  MEASURE_LOUDNESS_JOB,
  READ_KEYFRAMES_AHEAD_JOB,
  READ_AGAIN_JOB,
  ReadAgainJobSchema,
  ScanLibraryJobSchema,
  REGENERATE_PREVIEWS_JOB,
  RegeneratePreviewsJobSchema,
  REGENERATE_TRICKPLAY_JOB,
  FETCH_LOGOS_JOB,
  RegenerateTrickplayJobSchema,
  FetchLogosJobSchema,
  DETECT_SEGMENTS_JOB,
  DETECTED_CREDITS_MARK,
  READ_CHAPTERS_MARK,
  DetectSegmentsJobSchema,
  CLEAR_LIBRARY_PARTS_JOB,
  ClearLibraryPartsJobSchema,
  CLEANUP_IMAGE_CACHE_JOB,
  NARROW_ARTWORK_JOB,
  CLEANUP_ARTEFACT_CACHE_JOB,
  CLEANUP_SESSIONS_JOB,
  CLEAR_OLD_DOWNLOADS_JOB,
  PREPARE_DOWNLOAD_JOB,
  PrepareDownloadJobSchema,
  PRUNE_HISTORY_JOB,
  CHECK_CATALOGUE_CONNECTIVITY_JOB,
  CHECK_TRANSCODER_JOB,
  SYNC_LINKED_CATALOGUES_JOB,
  REFRESH_LIVE_TV_JOB,
  CHECK_LIVE_CHANNELS_JOB,
  CHECK_REQUESTS_JOB,
  CHECK_DISK_SPACE_JOB,
  CHECK_FOLLOWED_SERIES_JOB,
  TAKE_BACKUP_JOB,
  SEND_MEDIA_DIGEST_JOB,
  SEND_TELEMETRY_JOB,
  DELIVER_WEBHOOK_JOB,
  PRUNE_WEBHOOK_DELIVERIES_JOB,
  PRUNE_LOGS_JOB,
  PRUNE_JOB_HISTORY_JOB,
  PRUNE_AUDIT_JOB,
  PRUNE_RESOURCE_HISTORY_JOB,
  REENCODE_JOB,
  PRE_TRANSCODE_JOB,
  FETCH_SUBTITLES_JOB,
  WRITE_SUBTITLES_JOB,
  FIND_ON_SCREEN_JOB,
  FIND_CHAPTERS_JOB,
  IMPORT_PLAN_JOB,
  IMPORT_RUN_JOB,
  ImportJobSchema,
  DeliverWebhookJobSchema,
  scheduleTriggerKind,
  RUN_PLUGIN_SCHEDULE_JOB,
  RunPluginScheduleJobSchema,
  RUN_PLUGIN_JOB,
  RunPluginJobSchema,
} from "@ValenceServer/jobs/JobQueue";
import { OFFICIAL_PLUGIN_KEYS } from "@ValenceSDK/package/OFFICIAL_PLUGIN_KEYS";
import { PLUGIN_API_VERSION } from "@ValenceSDK/manifest/PLUGIN_API_VERSION";
import { createCatalogueClient } from "@ValenceServer/plugins/catalogue/createCatalogueClient";
import { createTrustedKeys } from "@ValenceServer/plugins/keys/createTrustedKeys";
import { createPluginFetch } from "@ValenceServer/plugins/network/createPluginFetch";
import { createPluginService } from "@ValenceServer/plugins/service/createPluginService";
import { createDatabasePluginStore } from "@ValenceServer/plugins/store/createDatabasePluginStore";
import { createPluginHost } from "@ValenceServer/plugins/host/createPluginHost";
import { createDatabaseMediaRefs } from "@ValenceServer/plugins/host/createDatabaseMediaRefs";
import { sealingKeyFrom } from "@ValenceServer/plugins/sealingKeyFrom";
import type { PluginService } from "@ValenceServer/plugins/service/createPluginService";
import type { EventBus } from "@ValenceServer/events/EventBus";
import { createDatabaseWebhookStore } from "@ValenceServer/webhooks/createDatabaseWebhookStore";
import { createPushDeliveries } from "@ValenceServer/notifications/createPushDeliveries";
import { createPushRelay } from "@ValenceServer/notifications/createPushRelay";
import { createDatabaseNotificationStore } from "@ValenceServer/notifications/createDatabaseNotificationStore";
import { notifyHousehold } from "@ValenceServer/notifications/notifyHousehold";
import { noticesOfNewMedia } from "@ValenceServer/notifications/noticesOfNewMedia";
import { splitDigest } from "@ValenceServer/notifications/splitDigest";
import { holdBackFrom } from "@ValenceServer/notifications/holdBackFrom";
import { partsForOne } from "@ValenceServer/notifications/partsForOne";
import { readDigestWindow } from "@ValenceServer/notifications/readDigestWindow";
import webPush from "web-push";
import type { VapidKeys } from "@ValenceServer/notifications/sendWebPush";
import { runWebhookDelivery } from "@ValenceServer/webhooks/runWebhookDelivery";
import { createWebhookEventBus } from "@ValenceServer/events/createWebhookEventBus";
import { collectScanRuns } from "@ValenceServer/events/collectScanRuns";
import { createReachabilityWatch } from "@ValenceServer/events/createReachabilityWatch";
import { readRequestsSetup } from "@ValenceServer/requests/readRequestsSetup";
import { createRequestsClient } from "@ValenceServer/requests/createRequestsClient";
import { createRequestsMonitor } from "@ValenceServer/requests/createRequestsMonitor";
import { createDiskPressureWatch } from "@ValenceServer/events/createDiskPressureWatch";
import { DiskUseSchema, MonitorDisksSchema } from "@ValenceServer/maintenance/DiskUse";
import {
  findDisksUnderPressure,
  findMountFor,
} from "@ValenceServer/maintenance/findDisksUnderPressure";
import { findMediaDisk } from "@ValenceServer/maintenance/findMediaDisk";
import { createDatabaseMaintenanceService } from "@ValenceServer/maintenance/createDatabaseMaintenanceService";
import { cleanupImageCache } from "@ValenceServer/maintenance/cleanupImageCache";
import { narrowEveryPicture } from "@ValenceServer/images/narrowEveryPicture";
import { sweepBookPages } from "@ValenceServer/maintenance/sweepBookPages";
import { createDatabaseMusicService } from "@ValenceServer/music/createDatabaseMusicService";
import { createDatabaseMusicStore } from "@ValenceServer/music/createDatabaseMusicStore";
import { createMusicArtwork } from "@ValenceServer/music/createMusicArtwork";
import { createMusicDevices } from "@ValenceServer/music/createMusicDevices";
import { createVideoDevices } from "@ValenceServer/video/createVideoDevices";
import { describeBookForRequest } from "@ValenceServer/requests/openLibrary/describeBookForRequest";
import { describeBookSeriesForRequest } from "@ValenceServer/requests/audible/describeBookSeriesForRequest";
import { readNarrations } from "@ValenceServer/requests/audible/readNarrations";
import { describeOpenLibraryBook } from "@ValenceServer/requests/openLibrary/describeOpenLibraryBook";
import { readOpenLibraryShelves } from "@ValenceServer/requests/openLibrary/readOpenLibraryShelves";
import { searchOpenLibrary } from "@ValenceServer/requests/openLibrary/searchOpenLibrary";
import { readOpenLibraryAbout } from "@ValenceServer/requests/openLibrary/readOpenLibraryAbout";
import type { OpenLibraryAbout } from "@ValenceServer/requests/openLibrary/readOpenLibraryAbout";
import { isBookRequest } from "@ValenceContracts/functions/isBookRequest";
import type { OpenLibraryShelf } from "@ValenceServer/requests/openLibrary/readOpenLibraryShelves";
import { keepCatalogueAnswers } from "@ValenceServer/music/web/keepCatalogueAnswers";
import { isAnAlbumLookup } from "@ValenceServer/music/web/isAnAlbumLookup";
import { isAppleMusicLookup } from "@ValenceServer/music/web/isAppleMusicLookup";
import { createMusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { enrichMusicLibrary } from "@ValenceServer/music/web/enrichMusicLibrary";
import { createCataloguePictures } from "@ValenceServer/music/web/createCataloguePictures";
import { createArtistMerges } from "@ValenceServer/music/createArtistMerges";
import { createAlbumCorrections } from "@ValenceServer/music/web/createAlbumCorrections";
import { createArtistStories } from "@ValenceServer/music/web/createArtistStories";
import { createMusicFileSystem } from "@ValenceServer/music/createMusicFileSystem";
import { createDatabasePlaylistService } from "@ValenceServer/playlists/createDatabasePlaylistService";
import { createDatabaseCollectionService } from "@ValenceServer/collections/createDatabaseCollectionService";
import type { MusicServices } from "@ValenceServer/music/MusicServices";
import { sweepArtefactCache } from "@ValenceServer/maintenance/sweepArtefactCache";
import { AudioStreamSchema, MediaItemSchema } from "@ValenceContracts/schemas/MediaItem";
import {
  TRICKPLAY_INTERVAL_SECONDS,
  TRICKPLAY_TILE_WIDTH,
  TRICKPLAY_COLUMNS,
  TRICKPLAY_ROWS,
} from "@ValenceServer/playback/PlaybackService";
import { cleanupSessions } from "@ValenceServer/maintenance/cleanupSessions";
import { checkCatalogueConnectivity } from "@ValenceServer/maintenance/checkCatalogueConnectivity";
import {
  JOB_DEFINITIONS,
  RESET_LIBRARY_JOB,
  jobDefinitionsFor,
  scheduleQueueNameFor,
} from "@ValenceServer/jobs/jobDefinitions";
import { createJobScheduleService } from "@ValenceServer/jobs/createJobScheduleService";
import { resolveJobsTimezone } from "@ValenceServer/jobs/resolveJobsTimezone";
import { createDatabaseJobTriggerStore } from "@ValenceServer/jobs/createDatabaseJobTriggerStore";
import { createMediaStore, markJobComplete } from "@ValenceServer/library/createMediaStore";
import { readKeyframesAhead } from "@ValenceServer/library/readKeyframesAhead";
import { createWorkLock } from "@ValenceServer/jobs/createWorkLock";
import { createDatabaseWorkLock } from "@ValenceServer/jobs/createDatabaseWorkLock";
import { createLibraryWorkRunner } from "@ValenceServer/jobs/createLibraryWorkRunner";
import { seedDefaultJobTriggers } from "@ValenceServer/jobs/seedDefaultJobTriggers";
import { untieRoles } from "@ValenceServer/auth/untieRoles";
import { seedDefaultRoles } from "@ValenceServer/auth/seedDefaultRoles";
import { giveAccountsUsernames } from "@ValenceServer/auth/giveAccountsUsernames";
import { ADMINISTRATOR_ROLE_NAME, DEFAULT_ROLE_NAME } from "@ValenceCore/functions/defaultRoles";
import { createDatabaseStatisticsService } from "@ValenceServer/statistics/createDatabaseStatisticsService";
import { withAuditNews } from "@ValenceServer/audit/withAuditNews";
import { withLinkingNews } from "@ValenceServer/linking/withLinkingNews";
import { createDatabaseAuditService } from "@ValenceServer/audit/createDatabaseAuditService";
import { createBackupService } from "@ValenceServer/backups/createBackupService";
import { RESTORE_COMMAND } from "@ValenceServer/backups/RESTORE_COMMAND";
import { createLibraryHealthReader } from "@ValenceServer/health/createLibraryHealthReader";
import { createUpdateChecker } from "@ValenceServer/updates/createUpdateChecker";
import { takeSnapshot } from "#dialect/takeSnapshot";
import { SNAPSHOT_TOOL } from "#dialect/SNAPSHOT_TOOL";
import { probeSnapshotTool } from "#dialect/probeSnapshotTool";
import { createDatabaseHistoryService } from "@ValenceServer/history/createDatabaseHistoryService";
import { createDatabaseDeviceNotes } from "@ValenceServer/devices/createDatabaseDeviceNotes";
import { createAskingDevices } from "@ValenceServer/devices/createAskingDevices";
import { brandsOf } from "@ValenceServer/web/brandsOf";
import { deviceOfRequest } from "@ValenceServer/devices/deviceOfRequest";
import { CALLER_HEADER } from "@ValenceServer/web/CALLER_HEADER";
import { createDatabaseSignInStore } from "@ValenceServer/accounts/createDatabaseSignInStore";
import { recordSignIn } from "@ValenceServer/accounts/recordSignIn";
import { createDatabasePermissionService } from "@ValenceServer/auth/createDatabasePermissionService";
import { followTheDownloads } from "@ValenceServer/downloads/followTheDownloads";
import { createDownloadService } from "@ValenceServer/downloads/createDownloadService";
import { createDatabaseReencodeService } from "@ValenceServer/reencode/createDatabaseReencodeService";
import { createPreTranscodingService } from "@ValenceServer/preTranscoding/createPreTranscodingService";
import { PRE_TRANSCODING_DEFAULTS } from "@ValenceContracts/schemas/PreTranscoding";
import { keepingProfile } from "@ValenceServer/downloads/keepingProfile";
import { watchADownload } from "@ValenceServer/downloads/watchADownload";
import { readCertificatesAgain } from "@ValenceServer/library/readCertificatesAgain";
import { stopPlayingOn } from "@ValenceServer/presence/stopPlayingOn";
import { localTime } from "@ValenceServer/statistics/localTime";
import { createDatabaseScreenTimeStore } from "@ValenceServer/screenTime/createDatabaseScreenTimeStore";
import { createScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";
import { activityOf } from "@ValenceServer/screenTime/activityOf";
import { createEpisodesHeard } from "@ValenceServer/screenTime/createEpisodesHeard";
import { settleCookieSecurity } from "@ValenceServer/settings/settleCookieSecurity";
import { readMediaFile } from "@ValenceServer/playback/readMediaFile";
import { EVERY_APP_ALLOWED } from "@ValenceContracts/schemas/AllowedApps";
import { readSessionFiles } from "@ValenceServer/playback/readSessionFiles";
import { isANarrowedKey } from "@ValenceServer/realtime/isANarrowedKey";
import { isASocketFromHere } from "@ValenceServer/realtime/isASocketFromHere";
import { isStillSignedIn } from "@ValenceServer/auth/isStillSignedIn";
import { createBetterAuthApiKeyService } from "@ValenceServer/auth/createBetterAuthApiKeyService";
import { valenceUserAgent } from "@ValenceCore/network/valenceUserAgent";
import { requestCatalogueOfAudiobook } from "@ValenceServer/requests/audible/requestCatalogueOfAudiobook";
import type { AudiobookFound } from "@ValenceServer/books/matching/AudiobookFound";

const READS_THE_REQUESTS_CONSOLE_EVERY_MS = 10_000;

const MEASURES_THIS_PROCESS_EVERY_MS = 5_000;

const SCREEN_TIME_COUNTED_EVERY_MS = 5_000;

const MEASURES_STREAMING_EVERY_MS = 1_000;

const BOOK_COVERS_AFTER_MS = 60_000;

const REFRESHES_WHAT_AIRS_AFTER_MS = 60_000;

const REFRESHES_WHAT_AIRS_EVERY_MS = 4 * 60 * 60 * 1000;

const REFRESHES_DISCOVERY_AFTER_MS = 10_000;

const REFRESHES_DISCOVERY_EVERY_MS = 20 * 60 * 1000;

const CHECKS_FOR_UPDATES_AFTER_MS = 15_000;

const CHECKS_FOR_UPDATES_EVERY_MS = 15 * 60 * 1000;

const HARDCOVER_BURST = 8;

const HARDCOVER_EVERY_MS = 1_100;

const MonitorResourceSampleSchema = z.object({
  resources: z.object({
    atMs: z.number(),
    systemCpuPercent: z.number(),
    loadAverage: z.number(),
    systemMemoryUsedBytes: z.number(),
    systemMemoryTotalBytes: z.number(),
    cpuCount: z.number(),
    graphics: z
      .object({ devicePercent: z.number().nullable(), encoderPercent: z.number().nullable() })
      .nullable()
      .default(null),
    network: z
      .object({ receivedBytesPerSecond: z.number(), sentBytesPerSecond: z.number() })
      .nullable()
      .default(null),
    streamedBytesPerSecond: z.number().nullable().default(null),
    disks: z.array(DiskUseSchema).default([]),
  }),
});
const env = readEnv(process.env);

const SERVER_VERSION = readServerVersion({
  fromEnvironment: env.VALENCE_VERSION,
  readManifest: () =>
    readFileSync(
      join(import.meta.dirname, "..", "..", "..", ".release-please-manifest.json"),
      "utf8",
    ),
});

checkDialect(env.DATABASE_URL, DIALECT);

const connection = databaseConnectionOf(env);
const { db, pool, schema } = createDatabase(env.DATABASE_URL, connection);

await checkServerVersion(db);

await migrateDatabase({
  db,
  databaseUrl: env.DATABASE_URL,
  tls: connection.tls,
  migrations: join(import.meta.dirname, "..", "drizzle", DIALECT),
  backups: {
    folder: env.BACKUP_DIR,
    keep: env.BACKUPS_KEPT,
    isEnabled: env.BACKUP_BEFORE_MIGRATE,
  },
  isAllowed: env.MIGRATE_ON_START,
  say: (_level, line) => {
    process.stdout.write(`${line}\n`);
  },
});

const settings = createDatabaseSettingsStore({
  db,
  onFellBack: (fields) => {
    process.stderr.write(
      `settings: could not read ${fields.join(", ")}, so the default is used until it is saved again; what was stored is kept\n`,
    );
  },
  defaults: {
    trustedOrigins: env.TRUSTED_ORIGINS,
    cookieSecure: env.COOKIE_SECURE ?? new URL(env.BETTER_AUTH_URL).protocol === "https:",
    setupCompletedAt: null,
    setupFlow: "finished",
    catalogueApiKey: env.CATALOGUE_API_KEY,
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
  },
});

const settleOwnershipOnce = async (): Promise<void> => {
  const { ownerAccountId } = await settings.read();

  const administrators = await db
    .select({ id: user.id, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.role, "admin"));

  const owner = settleTheOwner(ownerAccountId, administrators);

  if (owner === null) {
    return;
  }

  await settings.write({ ownerAccountId: owner });

  log.info("auth", `this server is owned by ${owner}`);
};

await settleOwnershipOnce();

const REALTIME_WINDOW_MS = 200;

const REALTIME_ENTITLEMENT_TTL_MS = 5000;

const REALTIME_HEARTBEAT_MS = 20000;

const JOB_PROGRESS_EVERY_MS = 1000;

const SESSION_LINGER_MS = 60_000;

const MONITOR_RETRY_MS = 5000;

const LOG_WINDOW_MS = 250;

const LOG_BATCH_SIZE = 200;

const LOG_DEDUPE_WINDOW_MS = 60_000;

const HISTORY_KEPT_FOR_DAYS = 365;

const WEBHOOK_DELIVERIES_KEPT_FOR_DAYS = 7;

const signInStore = createDatabaseSignInStore(db);
const historyService = createDatabaseHistoryService(db);
const deviceNotes = createDatabaseDeviceNotes(db);
const askingDevices = createAskingDevices();
const statisticsService = createDatabaseStatisticsService(db);
const auditService = withAuditNews(createDatabaseAuditService(db), () => {
  realtime.publish("audit", { changed: true }, { kind: "everyone" });
});
const backupService = createBackupService({
  folder: env.BACKUP_DIR,
  kept: env.BACKUPS_KEPT,
  tool: SNAPSHOT_TOOL,
  restoreCommand: RESTORE_COMMAND,
  probe: () => probeSnapshotTool(),
  take: (name) =>
    takeSnapshot({
      databaseUrl: env.DATABASE_URL,
      tls: connection.tls,
      folder: env.BACKUP_DIR,
      name,
    }),
});

const persisted = await settleCookieSecurity(settings, env.COOKIE_SECURE);

const shareService = createDatabaseShareService(db);

/**
 * Gives every account without a username one, oldest first, so it can sign in by one.
 *
 * @returns How many accounts were given a username.
 */
const nameEveryAccount = () =>
  giveAccountsUsernames({
    accounts: () =>
      db
        .select({ id: user.id, name: user.name, email: user.email, username: user.username })
        .from(user)
        .orderBy(asc(user.createdAt)),
    assign: async (accountId, username) => {
      await db
        .update(user)
        .set({ username, displayUsername: username })
        .where(and(eq(user.id, accountId), isNull(user.username)));
    },
  });

const auth = createAuth({
  env,
  database: drizzleAdapter(db, { provider: AUTH_PROVIDER, schema }),
  settings,
  cookieSecure: persisted.cookieSecure,
  onUserCreated: async (userId) => {
    await insertUnlessPresent(db, userProfile, {
      values: [{ userId, wayInId: randomUUID() }],
      target: userProfile.userId,
    });
    await giveDefaultRole(userId);
    await nameEveryAccount();

    const [made] = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    void events.publish({
      event: "account.created",
      data: { accountId: userId, name: made?.name ?? t("common.somebody") },
    });
  },
  onUserChanged: () => {
    tellRequestsWhoIsWhoLater();

    return Promise.resolve();
  },
  onSignInSettled: (attempt) => {
    const audited = auditOfAuthRequest(attempt);
    const { deviceId } = attempt.device;

    void (async () => {
      const renamed =
        attempt.account === null || deviceId === null
          ? null
          : ((await deviceNotes.renamedBy(attempt.account.id)).get(deviceId) ?? null);
      const occurrence = describeSignInAttempt(attempt, renamed);

      if (occurrence !== null) {
        await events.publish(occurrence);
      }
    })().catch((error: Error) => {
      log.warn("auth", `a sign-in was not announced: ${error.message}`);
    });

    if (audited !== null) {
      const recording =
        audited.action === "auth.signInFailed"
          ? { foldWithinMs: FAILED_SIGN_IN_FOLD_WITHIN_MS }
          : {};

      void auditService.record(audited, recording).catch((error) => {
        log.warn("auth", `a sign-in was not written to the audit log: ${String(error)}`);
      });
    }
  },
  onDeviceCodeIssued: (userCode, headers) => {
    askingDevices.note(userCode, {
      ...deviceOfRequest(headers),
      address: headers?.get(CALLER_HEADER) ?? null,
    });
  },
  onSessionStarted: async (sessionId, headers) => {
    const { deviceId, identity } = deviceOfRequest(headers);

    await deviceNotes
      .note(sessionId, { deviceId, identity, at: new Date() })
      .catch((error: Error) => {
        log.warn("auth", `could not note which device signed in: ${error.message}`);
      });
  },
  onSessionEnded: (sessionId) => {
    signedInSockets.close({ sessionIds: [sessionId] });
  },
  onSignedOut: async ({ userId, address, userAgent }) => {
    const [account] = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    await auditService
      .record({
        actorId: userId,
        actorName: account?.name ?? "",
        action: "auth.signedOut",
        target: account?.name ?? null,
        address,
        userAgent,
      })
      .catch((error) => {
        log.warn("auth", `a sign-out was not written to the audit log: ${String(error)}`);
      });
  },
  onSignedIn: async (userId, at) => {
    await recordSignIn({
      store: signInStore,
      userId,
      at,
      lastSignInAt: await signInStore.lastSignInAt(userId),
    });
  },
  onPasswordResetRequested: async (email, url, name) => {
    await handOverResetLink(
      {
        email,
        url,
        send: () => emailPasswordReset(emailService, { to: email, name, url, at: Date.now() }),
      },
      { log, toConsole: (line) => theConsole.asOwn(() => process.stdout.write(line)) },
    );
  },
});

const setupCode = createSetupCode();

/**
 * Counts the accounts on this server, which is what first-run setup asks to decide whether the
 * server belongs to anybody yet.
 *
 * @returns How many accounts there are.
 */
const countUsers = async (): Promise<number> => {
  const rows = await db.select({ total: count() }).from(user);

  return rows[0]?.total ?? 0;
};

/**
 * How much disk the media itself takes, across this server's own libraries. Reported beside what
 * Valence has added to it, since the useful question on the dashboard is which of the two is growing.
 * A library kept from a linked server is left out, since its files are on that server's disk.
 */
const readLibraryBytes = async (): Promise<number> => {
  const rows = await db
    .select({ total: sql<number>`coalesce(sum(${mediaItem.sizeBytes}), 0)` })
    .from(mediaItem)
    .innerJoin(library, eq(library.id, mediaItem.libraryId))
    .where(and(isFileThere(), heldOnThisServer()));

  return Number(rows[0]?.total ?? 0);
};

const storedPermissions = createDatabasePermissionService(db);

const chosenProfiles = createDatabaseChosenProfiles(db);

const realtime = createRealtimeRegistry({
  entitlements: createEntitlements({
    resolve: async (accountId, profileId) => {
      const standing = profileId === null ? null : await profileService.standingOf(profileId);

      return narrowToProfile(await storedPermissions.resolve(accountId), {
        mustChoose: standing === null || standing.userId !== accountId,
        profile: standing,
      });
    },
    now: () => Date.now(),
    ttlMs: REALTIME_ENTITLEMENT_TTL_MS,
  }),
  now: () => Date.now(),
  schedule: createRealtimeClock(),
  windowMs: REALTIME_WINDOW_MS,
});

const requestsHeard = new Set<() => void>();

/**
 * Says the requests have changed: the app reads them again before telling every open client, so a
 * page that reads them as soon as it is told sees how they stand now.
 */
const sayRequestsChanged = (): void => {
  for (const listener of requestsHeard) {
    listener();
  }
};

const logScope = createLogScope();

/**
 * Which job run a line belongs to, where the code writing it is running inside one. Read from the
 * same ambient context a log line's own `jobId` comes from, so a per-item failure deep inside a scan
 * or a render can be attributed to the run without threading a job id through every call in between.
 *
 * @returns The job run's id, or null where nothing running now is a job.
 */
const jobIdInScope = (): string | null => logScope.current().jobId ?? null;

const logStore = createDatabaseLogStore(db);

const jobHistory = createJobHistoryStore(db);

const resourceHistory = createResourceHistoryStore(db);

let hearConsole: ((line: string, stream: ConsoleStream) => void) | null = null;

const theConsole = captureConsole((line, stream) => {
  hearConsole?.(line, stream);
});

const log = createLogger({
  store: logStore,
  now: () => Date.now(),
  newId: () => randomUUID(),
  schedule: createRealtimeClock(),
  writeLine: (line, level) => {
    theConsole.asOwn(() => {
      if (level === "error" || level === "warn") {
        process.stderr.write(line);

        return;
      }

      process.stdout.write(line);
    });

    hearConsole = (line, stream) => {
      log[stream === "stderr" ? "warn" : "info"]("console", line, { isQuiet: true });
    };
  },
  windowMs: LOG_WINDOW_MS,
  batchSize: LOG_BATCH_SIZE,
  dedupeWindowMs: LOG_DEDUPE_WINDOW_MS,
  ambient: () => logScope.current(),
  onRecord: (record) => {
    realtime.publish("logs", asJsonLog(record), { kind: "everyone" });
  },
});

const setupCodeNotice = createSetupCodeNotice({
  code: setupCode.code,
  path: setupCodePath(env.PROFILE_IMAGE_DIR),
  countUsers,
  toConsole: (text) => {
    theConsole.asOwn(() => process.stdout.write(text));
  },
  log,
});

process.on("unhandledRejection", (reason) => {
  log.error(
    "server",
    `nothing was waiting to hear that this failed, so it is only logged: ${reason instanceof Error ? (reason.stack ?? reason.message) : String(reason)}`,
  );
});

const emailService = createEmailService({
  settings,
  sends: createDatabaseEmailSendStore(db),
  environment: { smtpUrl: env.SMTP_URL, smtpFrom: env.SMTP_FROM },
  log,
});

const fetchedSubtitles = createFetchedSubtitleStore(
  env.SUBTITLE_DIR ?? join(dirname(env.PROFILE_IMAGE_DIR), "subtitles"),
);

const subtitleFinder = createSubtitleFinder({
  db,
  settings,
  store: fetchedSubtitles,
  canWriteSubtitles: async () => (await transcoder.capabilities()).canWriteSubtitles,
  releaseOf: async (path) => {
    if (requestsClient === null || requests?.overview().isReachable !== true) {
      return null;
    }

    const answer = await requestsClient.filedOrigins([path]);

    return answer.kind === "answered" ? (answer.value[path]?.release ?? null) : null;
  },
});

const requestPasswordReset = createPasswordResetRequests({
  findAccount: (ask) => findResetAccount(db, ask),
  request: async (email, redirectTo) => {
    await auth.api.requestPasswordReset({ body: { email, redirectTo } }).catch((error) => {
      log.warn("auth", `password reset could not be asked for: ${String(error)}`);
    });
  },
});

/**
 * Reads what an account is called, for the events that say who they are about.
 *
 * @param accountId - Whose name to read, or null where nobody is signed in.
 * @returns The name, or null where nobody is signed in or the account has since gone.
 */
const nameOfAccount = async (accountId: string | null): Promise<string | null> => {
  if (accountId === null) {
    return null;
  }

  const [named] = await db
    .select({ name: user.name, household: userProfile.displayName })
    .from(user)
    .leftJoin(userProfile, eq(userProfile.userId, user.id))
    .where(eq(user.id, accountId))
    .limit(1);

  if (named === undefined) {
    return null;
  }

  const profiles = await db
    .select({ name: viewerProfile.name, isOwner: viewerProfile.isOwner })
    .from(viewerProfile)
    .where(eq(viewerProfile.userId, accountId));

  return householdNameOf({ ...named, profiles });
};

/**
 * Fills out what a viewing was of, which presence does not hold.
 *
 * Presence knows who is connected and which item they asked for; the poster, the library it sits in
 * and what kind of thing it is all live in the catalogue. Reading them here keeps presence an
 * in-memory view of connections rather than a second, staler copy of the library.
 *
 * @param viewing - Who is watching what, as presence saw it.
 * @returns The viewing as a subscriber reads it, or nothing where the item has since gone.
 */
const describeViewing = async (viewing: PresenceViewing): Promise<ViewingData | null> => {
  const item = await libraryService.getMedia(viewing.mediaId);

  if (item === null) {
    return null;
  }

  const shelf = (await libraryService.list(asTheServer)).find((one) => one.id === item.libraryId);
  const kind = mediaKindOf(
    { seriesTitle: item.metadata.seriesTitle ?? null },
    shelf?.kind ?? "movies",
  );

  return {
    accountId: viewing.accountId,
    accountName: await nameOfAccount(viewing.accountId),
    profileId: viewing.profileId,
    profileName: viewing.profileName,
    fromServer: viewing.fromServer,
    item: {
      itemId: item.id,
      kind,
      title: item.title,
      seriesTitle: item.metadata.seriesTitle ?? null,
      seasonNumber: item.metadata.seasonNumber ?? null,
      episodeNumber: item.metadata.episodeNumber ?? null,
      year: item.year ?? null,
      posterUrl: await libraryService.readArtworkUrl(viewing.mediaId, "poster"),
      libraryId: item.libraryId,
      libraryName: shelf?.name ?? t("common.aLibrary"),
      overview: item.metadata.overview ?? null,
      durationSeconds: item.durationSeconds,
      genres: item.metadata.genres ?? [],
      rating: item.metadata.rating ?? null,
      quality: kind === "song" ? null : describeQuality(item.width, item.height, item.videoRange),
    },
    deviceLabel: viewing.deviceLabel,
    clientLabel: viewing.clientLabel,
    mode: viewing.mode,
  };
};

/**
 * Fills out what a device was playing when it played a song, in the shape a viewing is told in. The
 * song is read from the music library, since the lookup a viewing is described with leaves songs out.
 *
 * @param play - The song, and the device it played on.
 * @returns The listening as a subscriber reads it, or nothing where the song has since gone.
 */
const describeListening = async ({
  device,
  report,
}: Play<MusicNowPlaying>): Promise<ViewingData | null> => {
  const [track] = await musicLibrary.listTracks(asTheServer, [report.trackId]);

  if (track === undefined) {
    return null;
  }

  const listening = listeningFor(
    report,
    await musicLibrary.readTrackFile(asTheServer, report.trackId),
  );
  const shelf = (await libraryService.list(asTheServer)).find((one) => one.id === track.libraryId);

  return {
    accountId: device.accountId,
    accountName: await nameOfAccount(device.accountId),
    profileId: device.profileId,
    profileName: device.profileName,
    fromServer: null,
    item: {
      itemId: track.id,
      kind: "song",
      title: track.title,
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      year: null,
      posterUrl: null,
      libraryId: track.libraryId,
      libraryName: shelf?.name ?? t("common.aLibrary"),
      overview: null,
      durationSeconds: track.durationSeconds,
      genres: [],
      rating: null,
      quality: null,
    },
    deviceLabel: device.deviceLabel,
    clientLabel: device.clientLabel,
    // oxlint-disable-next-line valence/no-hard-coded-strings -- a playback mode a subscriber matches on, not words a person reads
    mode: listening.delivery === "encoded" ? "Transcode" : "DirectPlay",
  };
};

/**
 * Fills out whose session it is, which presence holds by id rather than by name.
 *
 * @param session - The session, as presence saw it.
 * @returns The session as a subscriber reads it.
 */
const describeSession = async (session: PresenceSession): Promise<SessionData> => ({
  accountId: session.accountId,
  accountName: await nameOfAccount(session.accountId),
  profileId: session.profileId,
  profileName: session.profileName,
  clientId: session.clientId,
  deviceLabel: session.deviceLabel,
  clientLabel: session.clientLabel,
  address: session.address,
  guestOf: session.guestOf,
  viaShare: session.viaShare,
  fromServer: session.fromServer,
});

const sessions = createSessionWatch({
  lingerMs: SESSION_LINGER_MS,
  schedule: createRealtimeClock(),
  now: () => Date.now(),
  onStarted: (session) => {
    void describeSession(session).then((described) => {
      void events.publish({ event: "session.started", data: described });
    });
  },
  onEnded: ({ lastedSeconds, ...session }) => {
    void describeSession(session).then((described) => {
      void events.publish({ event: "session.ended", data: { ...described, lastedSeconds } });
    });
  },
});

/**
 * Tells plugins as somebody's playing pauses, carries on or gets further.
 *
 * @param topic - Which moment it is.
 * @param playing - Who is playing what, where it has got to, and on which device.
 */
const tellPluginsOfPlaying = (
  topic: PlaybackMoment,
  playing: Parameters<typeof playbackEventOf>[2],
): void => {
  running.plugins?.tellOf([playbackEventOf(topic, Date.now(), playing)]);
};

/**
 * The watchers that tell plugins as a song or a book playing on a device pauses, carries on or
 * gets further.
 *
 * @param itemOf - What a device's report says is playing.
 * @returns The watchers, for a play tracker.
 */
const pluginsHearPlays = <Report>(
  itemOf: (report: Report) => string,
): Pick<PlayWatchers<Report>, "onPaused" | "onResumed" | "onProgress"> => {
  const tell =
    (topic: PlaybackMoment) =>
    ({ device, report }: Play<Report>, reached: Reached): void => {
      tellPluginsOfPlaying(topic, {
        accountId: device.accountId,
        profileId: device.profileId,
        mediaId: itemOf(report),
        positionSeconds: reached.positionSeconds,
        durationSeconds: reached.durationSeconds,
        clientKind: device.clientKind ?? null,
        deviceLabel: device.deviceLabel,
      });
    };

  return {
    onPaused: tell("playback.paused"),
    onResumed: tell("playback.resumed"),
    onProgress: tell("playback.progress"),
  };
};

const presence = createPresenceService({
  onPlaybackPaused: (viewing) => {
    tellPluginsOfPlaying("playback.paused", viewing);
  },
  onPlaybackResumed: (viewing) => {
    tellPluginsOfPlaying("playback.resumed", viewing);
  },
  onPlaybackProgress: (viewing) => {
    tellPluginsOfPlaying("playback.progress", viewing);
  },
  onPlaybackStarted: (viewing) => {
    void describeViewing(viewing).then((described) => {
      if (described !== null) {
        void events.publish({ event: "playback.started", data: described });
      }
    });
  },
  onPlaybackStopped: (viewing) => {
    void describeViewing(viewing).then((described) => {
      if (described !== null) {
        void events.publish({
          event: "playback.stopped",
          data: {
            ...described,
            positionSeconds: viewing.positionSeconds,
            durationSeconds: viewing.durationSeconds,
          },
        });
      }
    });
  },
  onSessionOpened: (session) => {
    sessions.opened(session);
  },
  onSessionClosed: (clientId) => {
    sessions.closed(clientId);
  },
});

presence.watch(() => {
  realtime.publish("sessions", { changed: true }, { kind: "everyone" });
});

const permissions = watchPermissionChanges(storedPermissions, {
  accountChanged: (userId) => {
    void realtime.recheck(userId);
    realtime.publish("profile", { changed: true }, { kind: "accounts", accountIds: [userId] });
  },
  everyoneChanged: () => {
    void realtime.recheckAll();
    realtime.publish("profile", { changed: true }, { kind: "everyone" });
  },
});

/**
 * Gives a freshly created account the role new accounts are meant to have, so somebody who has just
 * signed up can do something rather than nothing until an administrator notices them.
 *
 * @param userId - The account that was just created.
 */
const giveDefaultRole = async (userId: string): Promise<void> => {
  const member = (await permissions.listRoles()).find((role) => role.name === DEFAULT_ROLE_NAME);

  if (member !== undefined) {
    await permissions.assignRole(userId, member.id);
  }
};

/**
 * Makes an account an administrator, used by first-run setup for the account that claims a server
 * nobody owns yet.
 *
 * Both halves of it, because two different things are read. The mark on the account is what the
 * screens ask about; the role is what every permission check in this server resolves against. An
 * account given one and not the other is an administrator in the chrome and a stranger to the API,
 * and that is how first-run setup left the only account on a new instance.
 *
 * Found without regard to case. What somebody typed into the setup form is not what is stored —
 * better-auth folds an address before it keeps it — so an email with a capital in it matched nothing
 * here, silently, and setup finished by reporting success and promoting nobody.
 *
 * @param email - The account to promote.
 */
const promoteToAdmin = async (email: string): Promise<string | null> => {
  const promoted = await db.transaction(async (transaction) => {
    const matching = sql`lower(${user.email}) = lower(${email})`;

    await transaction.update(user).set({ role: "admin" }).where(matching);

    return transaction.select({ id: user.id }).from(user).where(matching);
  });

  if (promoted.length === 0) {
    log.warn("auth", `no account at ${email} to make an administrator`);

    return null;
  }

  const administrator = (await permissions.listRoles()).find(
    (role) => role.name === ADMINISTRATOR_ROLE_NAME,
  );

  if (administrator === undefined) {
    log.warn("auth", "there is no Administrator role to give");

    return promoted[0]?.id ?? null;
  }

  for (const account of promoted) {
    await permissions.assignRole(account.id, administrator.id);
  }

  return promoted[0]?.id ?? null;
};
await movePhotographsOnce({
  from: join(env.IMAGE_CACHE_DIR, "profiles"),
  to: env.PROFILE_IMAGE_DIR,
  files: {
    list: async (directory) => {
      const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);

      return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
    },
    ensure: async (directory) => {
      await mkdir(directory, { recursive: true });
    },
    has: isThere,
    move: moveFile,
  },
  onProblem: (name, reason) => {
    log.error("server", `profiles: ${name} could not be moved — ${reason.message}`);
  },
});

const profileService = createDatabaseProfileService(db, env.PROFILE_IMAGE_DIR);

const householdService = createDatabaseHouseholdService(db, env.PROFILE_IMAGE_DIR);

const upgradedFaces = await upgradeFaces(
  env.PROFILE_IMAGE_DIR,
  [
    ...(
      await db
        .select({ photoPath: viewerProfile.photoPath, look: viewerProfile.avatarLook })
        .from(viewerProfile)
    ).map((row) => ({
      photoPath: row.photoPath,
      frame: row.look?.kind === "photo" ? row.look.frame : null,
      tone: toneOfFilter(row.look?.kind === "photo" ? row.look.filter : undefined),
    })),
    ...(
      await db
        .select({ photoPath: userProfile.photoPath, frame: userProfile.photoFrame })
        .from(userProfile)
    ).map((row) => ({ photoPath: row.photoPath, frame: row.frame, tone: null })),
  ].flatMap((row) =>
    row.photoPath === null ? [] : [{ name: row.photoPath, frame: row.frame, tone: row.tone }],
  ),
  (name, reason) => {
    log.error(
      "server",
      `profiles: ${name} could not be read, so it will not be shown until a new picture is uploaded — ${reason.message}`,
    );
  },
);

void Promise.all([
  profileService.colourEveryPictureFace(),
  householdService.colourEveryPictureFace(),
])
  .then(([profiles, accounts]) => {
    const coloured = profiles + accounts;

    if (coloured > 0) {
      log.info("server", `profiles: ${coloured.toString()} colour(s) taken from their pictures`);
    }
  })
  .catch((error: Error) => {
    log.warn(
      "server",
      `profiles: colours could not be taken from their pictures — ${error.message}`,
    );
  });

if (upgradedFaces.moved + upgradedFaces.processed > 0) {
  log.info(
    "server",
    `profiles: ${upgradedFaces.moved.toString()} picture(s) kept as originals, ${upgradedFaces.processed.toString()} processed`,
  );
}

const collectionArtworkDir = join(env.PROFILE_IMAGE_DIR, "..", "collections");

const playlistArtworkDir = join(env.PROFILE_IMAGE_DIR, "..", "playlists");

const keptSettings = await settings.read();

const keptUploads = [
  {
    directory: env.PROFILE_IMAGE_DIR,
    pictures: [keptSettings.splashscreenFile, keptSettings.brandLogoFile].flatMap((name) =>
      name === null ? [] : [{ name, cropping: null }],
    ),
  },
  {
    directory: collectionArtworkDir,
    pictures: (
      await db
        .select({ name: collection.artworkPath, frame: collection.artworkFrame })
        .from(collection)
    ).flatMap(({ name, frame }) =>
      name === null ? [] : [{ name, cropping: { crop: CROPS.poster, frame } }],
    ),
  },
  {
    directory: playlistArtworkDir,
    pictures: (
      await db.select({ name: playlist.artworkPath, frame: playlist.artworkFrame }).from(playlist)
    ).flatMap(({ name, frame }) =>
      name === null ? [] : [{ name, cropping: { crop: CROPS.cover, frame } }],
    ),
  },
];

for (const { directory, pictures } of keptUploads) {
  const upgraded = await upgradePictures(directory, pictures, (name, reason) => {
    log.error("server", `pictures: ${name} could not be cleaned — ${reason.message}`);
  });

  if (upgraded.moved + upgraded.processed > 0) {
    log.info(
      "server",
      `pictures: ${upgraded.moved.toString()} upload(s) in ${directory} kept as originals, ${upgraded.processed.toString()} cleaned`,
    );
  }
}

const splashscreen = createFileSplashscreenStore(env.PROFILE_IMAGE_DIR, settings);
const brandLogo = createFilePictureStore({
  directory: env.PROFILE_IMAGE_DIR,
  current: async () => (await settings.read()).brandLogoFile,
  keep: async (file) => {
    await settings.write({ brandLogoFile: file });
  },
  prefix: "brand-logo",
  address: brandLogoAddress,
  limits: BRAND_LOGO_LIMITS,
});

const bookService = createDatabaseBookService(
  db,
  env.IMAGE_CACHE_DIR,
  {
    search: (query) => searchOpenLibrary(musicWeb, query),
    describe: (openLibraryId) => describeOpenLibraryBook(musicWeb, openLibraryId),
    picture: (url) => musicWeb.bytes(url),
    now: {
      search: (query) => searchOpenLibrary(musicWeb.urgent ?? musicWeb, query),
      describe: (openLibraryId) =>
        describeOpenLibraryBook(musicWeb.urgent ?? musicWeb, openLibraryId),
      picture: (url) => (musicWeb.urgent ?? musicWeb).bytes(url),
    },
  },
  async () => (await settings.read()).chapters.prefersFound,
);

const chapterTitles = createDatabaseChapterTitles(db, async () => (await settings.read()).chapters);

/**
 * Looks for the books on a shelf on Open Library in the background, keeping the cover there for
 * each one surely matched, without holding up whatever asked.
 *
 * @param libraryId - The shelf, or every shelf where none is given.
 */
const matchBookCovers = (libraryId?: string): void => {
  void bookService
    .matchCovers(libraryId)
    .then((matched) => {
      if (matched > 0) {
        log.info("catalogue", `matched ${matched.toString()} covers on Open Library`);
      }
    })
    .catch((error: Error) => {
      log.warn("catalogue", `matching covers on Open Library failed: ${error.message}`);
    });
};

setTimeout(() => {
  matchBookCovers();
}, BOOK_COVERS_AFTER_MS);

const partsOf = createPartsOf(db);

const running: { plugins: PluginService | null } = { plugins: null };

const devHosts = readDevHosts(env.VALENCE_DEV_HOSTS, env.NODE_ENV);

const mediaService = createTranscoderClient({
  baseUrl: env.TRANSCODER_URL,
  secret: env.TRANSCODER_SECRET,
  beforeEachCall: () => heldJobs.untilResumed(),
});

const streamedFilms = createDatabaseStreamedFilms(db);

/**
 * The plugins, once they have started, for what is asked of a plugin's source.
 *
 * @returns The plugin service.
 */
const startedPlugins = (): PluginService => {
  if (running.plugins === null) {
    throw new MessageError(toMessage("server.main.pluginsHaveNotStartedYet"));
  }

  return running.plugins;
};

const streamedLinks = createStreamedLinks({
  choiceOf: streamedFilms.choiceOf,
  pathOf: streamedFilms.pathOf,
  titleOf: async (mediaItemId) => {
    const path = await streamedFilms.pathOf(mediaItemId);
    const tmdbId = path === null ? null : readStreamedPath(path);
    const described = tmdbId === null ? null : await describeForRequest(tmdbId, "film");

    return tmdbId === null || described === null
      ? null
      : {
          kind: "film",
          catalogueId: tmdbId.toString(),
          tmdbId: tmdbId.toString(),
          imdbId: described.imdbId ?? null,
          title: described.title,
          year: described.year,
        };
  },
  source: (pluginId, sourceId) => startedPlugins().source(pluginId, sourceId),
  sourceNameOf: async (pluginId, sourceId) =>
    (
      await startedPlugins().contributions({ isAdmin: true, isChild: false, grants: new Set() })
    ).sources.find((one) => one.pluginId === pluginId && one.sourceId === sourceId)?.title ??
    pluginId,
  isOffered: async (pluginId, sourceId) =>
    running.plugins !== null &&
    (
      await running.plugins.contributions({ isAdmin: true, isChild: false, grants: new Set() })
    ).sources.some((one) => one.pluginId === pluginId && one.sourceId === sourceId),
  linkHostsOf: (pluginId) => startedPlugins().linkHostsOf(pluginId),
  register: async (key, remote) => {
    await mediaService.registerRemote?.(key, remote);
  },
  stateOf: async (key) =>
    (await mediaService.remoteState?.(key)) ?? { isRegistered: true, hasExpired: false },
});

const transcoder = withStreamedInputs(
  withJoinedInputs(mediaService, partsOf, createPartsOfMany(db)),
  {
    itemOfPath: async (path) => {
      const tmdbId = readStreamedPath(path);

      return tmdbId === null ? null : streamedFilms.itemOf(tmdbId);
    },
    fileNameOf: async (mediaItemId) =>
      (await streamedFilms.choiceOf(mediaItemId))?.fileName ?? null,
    links: streamedLinks,
    devHosts,
  },
);

const TELEMETRY_AFTER_START_SECONDS = 300;

const databaseKind = readDatabaseKind(env.DATABASE_URL, connection.tls).catch(
  (): "postgres" | "mysql" => DIALECT,
);

const telemetry = createTelemetryService({
  settings,
  isHeldOffByEnvironment: isTelemetryHeldOff(env),
  address: env.VALENCE_TELEMETRY_URL,
  version: SERVER_VERSION,
  host: {
    installMethod: () =>
      detectInstallMethod({
        exists: (path) => existsSync(path),
        readFile: (path) => readFileSync(path, "utf8"),
        nodeEnv: env.NODE_ENV,
      }),
    os: () => ({ platform: platform(), release: release(), arch: arch() }),
    cores: () => cpus(),
    totalMemoryBytes: () => totalmem(),
  },
  listDevices: async () => (await transcoder.listDevices?.()) ?? [],
  provedAccels: async () => (await transcoder.capabilities()).hardwareAccels,
  database: () => databaseKind,
  library: () => countTelemetryLibrary(db),
  log: (line) => {
    log.info("server", line);
  },
});

const musicArtworkDir = join(env.IMAGE_CACHE_DIR, "music");

const musicLibrary = createDatabaseMusicService(db);

const musicStore = createDatabaseMusicStore(db);

const musicArtwork = createMusicArtwork(musicArtworkDir);

const AUDIO_DB_FREE_KEY = "123";

const diskAnswers = createDiskAnswers(join(env.IMAGE_CACHE_DIR, "answers"));

const APPLE_CATALOGUE_KEPT_MS = 6 * 60 * 60 * 1000;

const APPLE_CATALOGUE_ON_DISK_MS = 24 * 60 * 60 * 1000;

const APPLE_CATALOGUE_HELD = 500;

const ALBUM_LOOKUPS_KEPT_MS = 10 * 60 * 1000;

const ALBUM_LOOKUPS_HELD = 100;

const MUSICBRAINZ_SERVER_HELD_MS = 5000;

const musicBrainzServerHeld = rememberFor<MusicBrainzServer>(MUSICBRAINZ_SERVER_HELD_MS, Date.now);

const appleKeptWeb = keepCatalogueAnswers(
  createMusicWeb({
    userAgent: valenceUserAgent(SERVER_VERSION, true),
    musicBrainzServer: () =>
      musicBrainzServerHeld.get(
        "musicbrainz",
        "server",
        async () => (await settings.read()).musicBrainz,
      ),
    onMirrorHeard: (server, isReachable) => {
      if (!musicBrainzReachability.heard(server.address, isReachable)) {
        return;
      }

      if (isReachable) {
        log.info("music", `your MusicBrainz server at ${server.address} answers again`);
      } else {
        log.warn(
          "music",
          server.fallsBack
            ? `your MusicBrainz server at ${server.address} could not be reached, so musicbrainz.org is asked instead; it is tried again every minute`
            : `your MusicBrainz server at ${server.address} could not be reached, and musicbrainz.org may not be asked instead`,
        );
      }
    },
    onLongWait: (host, waitedMs, ahead, level) => {
      log.warn(
        "music",
        `a ${level} lookup at ${host} waited ${Math.round(waitedMs / 1000).toString()} s for its turn, with ${ahead.toString()} queued ahead of it`,
      );
    },
    spacingMs: {
      "musicbrainz.org": 1000,
      "coverartarchive.org": 250,
      "www.theaudiodb.com": 2100,
      "webservice.fanart.tv": 250,
      "flagcdn.com": 250,
      "upload.wikimedia.org": 250,
      "lrclib.net": 250,
      "api.deezer.com": 110,
      "api.listenbrainz.org": 1000,
      "ws.audioscrobbler.com": 250,
      "openlibrary.org": 1000,
      "covers.openlibrary.org": 250,
      "itunes.apple.com": 3000,
      "music.apple.com": 1000,
      "www.wikidata.org": 250,
      "en.wikipedia.org": 250,
      "graphql.anilist.co": 2100,
    },
  }),
  {
    isKept: isAppleMusicLookup,
    livesForMs: APPLE_CATALOGUE_KEPT_MS,
    holds: APPLE_CATALOGUE_HELD,
    onDisk: { answers: diskAnswers, livesForMs: APPLE_CATALOGUE_ON_DISK_MS },
  },
);

const musicWeb = keepCatalogueAnswers(appleKeptWeb, {
  isKept: isAnAlbumLookup,
  livesForMs: ALBUM_LOOKUPS_KEPT_MS,
  holds: ALBUM_LOOKUPS_HELD,
  onDisk: null,
});

const musicWebNow = musicWeb.urgent ?? musicWeb;

const askedWeb = createMusicWeb({
  userAgent: valenceUserAgent(SERVER_VERSION, true),
  spacingMs: { "openlibrary.org": 1000, "covers.openlibrary.org": 250 },
});

/**
 * Looks for what a music library's files left out on the web, where the server has been told it
 * may: covers and artists' photographs, unless the library keeps only its own, music videos and
 * song words.
 *
 * @param libraryId - The library.
 * @param jobId - The scan it is part of, for progress and cancellation.
 * @param isAgain - Whether to ask again about what was not found before, as a forced scan does.
 */
const lookUpMusic = async (libraryId: string, jobId: string, isAgain: boolean): Promise<void> => {
  const current = await settings.read();

  if (!current.fetchesMusicDetails) {
    return;
  }

  const [shelf] = await db
    .select({ looksUpArtwork: library.looksUpArtwork })
    .from(library)
    .where(eq(library.id, libraryId));

  const found = await enrichMusicLibrary({
    libraryId,
    store: musicStore,
    web: musicWeb,
    artwork: musicArtwork,
    audioDbKey: current.audioDbKey === "" ? AUDIO_DB_FREE_KEY : current.audioDbKey,
    fanartKey: current.fanartKey,
    looksUpArtwork: shelf?.looksUpArtwork ?? true,
    isAgain,
    onProgress: (done, total) => {
      jobs.reportProgress(
        jobId,
        toMessage("server.main.doneOfTotalLookedUp", {
          done: done.toString(),
          total: total.toString(),
        }),
        done,
        total,
      );
    },
    isCancelled: () => jobs.isCancelled(jobId),
  });

  log.info(
    "scanner",
    `music looked up on the web: ${found.covers.toString()} covers, ${found.pictures.toString()} photographs, ${found.videos.toString()} videos, ${found.lyrics.toString()} lyrics`,
  );
};

/**
 * Fills out what a device was playing when it played an audiobook, in the shape a viewing is told
 * in, from the book itself, which is not one of the library's media items.
 *
 * @param play - The audiobook, and the device it played on.
 * @returns The listening as a subscriber reads it, or nothing where the book has since gone.
 */
const describeBookListening = async ({
  device,
  report,
}: Play<NowListening>): Promise<ViewingData | null> => {
  const found = await bookService.read(report.bookId);

  if (found === null) {
    return null;
  }

  const { book: heard } = found;
  const shelf = (await libraryService.list(asTheServer)).find((one) => one.id === heard.libraryId);

  return {
    accountId: device.accountId,
    accountName: await nameOfAccount(device.accountId),
    profileId: device.profileId,
    profileName: device.profileName,
    fromServer: null,
    item: {
      itemId: heard.id,
      kind: "book",
      title: heard.title,
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      year: heard.year,
      posterUrl: heard.posterUrl ?? null,
      libraryId: heard.libraryId,
      libraryName: shelf?.name ?? t("common.aLibrary"),
      overview: heard.overview,
      durationSeconds: report.durationSeconds,
      genres: heard.genres ?? [],
      rating: heard.rating,
      quality: null,
    },
    deviceLabel: device.deviceLabel,
    clientLabel: device.clientLabel,
    mode: "DirectPlay",
  };
};

const inTurnPerDevice = createQueuePerKey();

const bookDevices = createBookDevices({
  presence,
  onChanged: () => {
    realtime.publish("sessions", { changed: true }, { kind: "everyone" });
  },
  plays: {
    now: () => Date.now(),
    ...pluginsHearPlays<NowListening>((report) => report.bookId),
    onStarted: (play) => {
      inTurnPerDevice(play.device.clientId, async () => {
        const described = await describeBookListening(play);

        if (described !== null) {
          await events.publish({ event: "playback.started", data: described });
        }
      });
    },
    onStopped: (play, reached) => {
      inTurnPerDevice(play.device.clientId, async () => {
        const described = await describeBookListening(play);

        if (described !== null) {
          await events.publish({ event: "playback.stopped", data: { ...described, ...reached } });
        }
      });
    },
  },
});

const videoDevices = createVideoDevices({
  presence,
  onChanged: (accountId) => {
    realtime.publish(
      "playback",
      { kind: "videoDevicesChanged" },
      { kind: "accounts", accountIds: [accountId] },
    );
  },
});

const cataloguePictureCache = createImageCache({
  directory: join(env.IMAGE_CACHE_DIR, "music-catalogue", "pictures"),
});

const musicPlays = createDatabaseMusicPlays(db);
const musicPlayedFrom = createDatabaseMusicPlayedFrom(db);

const PLAY_COUNTS_AFTER_SECONDS = 30;

const musicPlaylists = createDatabasePlaylistService(db, musicLibrary, playlistArtworkDir);

const appleTold = createAppleTold(diskAnswers);

const cataloguePictures = createCataloguePictures({
  directory: join(env.IMAGE_CACHE_DIR, "music-catalogue", "found"),
  appleArtistIdOf: (name) => appleTold.artistIdOf(name),
  web: musicWeb.soon ?? musicWeb,
  readImage: (url) => cataloguePictureCache.read(url),
});

const flagCovers = createFlagCovers({
  directory: join(env.IMAGE_CACHE_DIR, "music-catalogue", "flags"),
  web: musicWeb.soon ?? musicWeb,
  onMade: (country) => {
    log.info("music", `chart covers: drew the tiled flag for ${country}`);
  },
});

const cityPictures = createCityPictures({
  directory: join(env.IMAGE_CACHE_DIR, "music-catalogue", "cities"),
  web: musicWeb.soon ?? musicWeb,
  onMade: (place, address) => {
    log.info("music", `chart covers: kept a photograph of ${place} from ${address}`);
  },
  onMissing: (place) => {
    log.warn("music", `chart covers: Wikipedia has no photograph of ${place}`);
  },
});

/**
 * The picture a chart is drawn on: a city's photograph, or its country's flag in tiles.
 *
 * @param chart - The chart.
 * @returns The picture, or nothing where none could be made.
 */
const chartPicture = async (chart: {
  place: string;
  country: string | null;
  isCity: boolean;
}): Promise<Uint8Array | null> =>
  chart.isCity
    ? cityPictures.read(chart.place).catch(() => null)
    : flagCovers.read(chart.country ?? "GL").catch(() => null);

const SONG_PREVIEWS_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

const LEADS_TRIED = 5;

/**
 * The artist an editors' playlist's card is drawn with: the first of the artists it is most made of
 * who has a photograph, or the first of them where none has.
 *
 * @param title - The playlist's name, for the log.
 * @param list - Its songs.
 * @returns The artist, or nothing for an empty playlist.
 */
const pictureLeadOf = async (title: string, list: ImportedList): Promise<string | null> => {
  const leads = leadArtistsOf(list, LEADS_TRIED);

  if (leads[0] === undefined) {
    log.warn("music", `catalogue playlists: found no main artist for "${title}"`);

    return null;
  }

  for (const lead of leads) {
    if ((await cataloguePictures.artistPicture(lead, null).catch(() => null)) !== null) {
      log.info("music", `catalogue playlists: "${title}" is led by ${lead}`);

      return lead;
    }
  }

  log.warn(
    "music",
    `catalogue playlists: found no photograph of any of the main artists of "${title}"`,
  );

  return leads[0];
};

/**
 * Gives an editors' playlist somebody has just opened a lead artist from the songs just read, where
 * it has none with a photograph yet, so its card need not wait for the next time the editors' rows
 * are read.
 *
 * @param url - The playlist's address at its catalogue.
 * @param list - Its songs, as just read.
 */
const leadOpenedEditorsPlaylist = async (url: string, list: ImportedList): Promise<void> => {
  const shown = await musicServices.editors?.find(url);

  if (shown === null || shown === undefined || shown.chart !== null) {
    return;
  }

  const hasFace =
    shown.leadArtist !== null &&
    (await cataloguePictures.artistPicture(shown.leadArtist, null).catch(() => null)) !== null;
  const lead = hasFace ? null : await pictureLeadOf(shown.title, list);

  if (lead !== null) {
    await musicServices.editors?.learnLead(url, lead);
  }
};

const songPreviews = createSongPreviews({
  web: musicWeb.soon ?? musicWeb,
  searchWeb: musicWeb,
  kept: createAnswerKeeper<SongFound | null>(SONG_PREVIEWS_KEPT_MS, {
    stored: {
      answers: answersUnder("deezer-songs-matched", diskAnswers),
      schema: SongFoundSchema.nullable(),
      livesForMs: SONG_PREVIEWS_KEPT_MS,
    },
  }),
});

/**
 * Tells the cover store where the record each song of a playlist is on has its cover, under the
 * record's kind where it is a single or an EP, so an album of the same name never takes it, and
 * remembers its artists' Apple ids, as the list names them, so its artists' pictures need not ask
 * Apple to search for them.
 *
 * @param list - The playlist as read, or nothing where it could not be.
 * @returns The same playlist.
 */
const learnCoversOf = (list: ImportedList | null): ImportedList | null => {
  for (const song of list?.songs ?? []) {
    for (const artist of song.appleArtists ?? []) {
      appleTold.learnArtist(artist.name, artist.id);
    }

    if (song.coverUrl !== undefined && song.coverUrl !== null) {
      void cataloguePictures
        .learnNamedCover(
          { title: song.album ?? song.title, artist: song.artist, type: song.albumType ?? null },
          song.coverUrl,
        )
        .catch(() => undefined);
    }
  }

  return list;
};

const TOP_SONGS_WAITED_FOR_MS = 2000;

/**
 * An artist's most played songs on Deezer, each with where its preview plays and its cover, which
 * Deezer's answer gives and is kept from it, and the library's own copy where somebody's library
 * has one. Deezer is waited on for two seconds at most, so a busy queue never holds the page; a
 * slower answer is kept for the next time it is asked.
 *
 * @param viewer - Who is asking, whose library is looked in.
 * @param artist - The artist's name.
 * @returns Their songs.
 */
const readTopSongs = async (viewer: Viewer, artist: string): Promise<ArtistTopSongs> => {
  const songs = await answerInTime(
    readArtistTopSongs(musicWebNow, artist),
    [],
    TOP_SONGS_WAITED_FOR_MS,
  );
  const found = await musicPlaylists.findSongs(
    viewer,
    songs.map((song) => ({ title: song.title, artist, album: song.album })),
  );
  const tracks = await musicLibrary.listTracks(
    viewer,
    found.flatMap((id) => (id === null ? [] : [id])),
  );
  const trackOf = new Map(tracks.map((track) => [track.id, track]));

  for (const song of songs) {
    if (song.coverUrl !== null && song.album !== null) {
      void cataloguePictures
        .learnNamedCover({ title: song.album, artist, type: song.albumType }, song.coverUrl)
        .catch(() => undefined);
    }
  }

  return {
    songs: songs.map((song, at) => ({
      title: song.title,
      album: song.album,
      seconds: song.seconds,
      previewUrl: song.previewUrl,
      coverUrl:
        song.album === null
          ? null
          : missingCoverUrl({ releaseId: null, title: song.album, artist, type: song.albumType }),
      track: trackOf.get(found[at] ?? "") ?? null,
    })),
  };
};

const musicServices: MusicServices = {
  playedFrom: musicPlayedFrom,
  plays: musicPlays,
  folders: createDatabasePlaylistFolders(db),
  library: musicLibrary,
  mixes: createMixes({
    music: musicLibrary,
    plays: musicPlays,
    onMade: (profileId, made) => {
      log.info("music", `mixes: made ${made.toString()} mixes for profile ${profileId}`);
    },
    onSuggested: (accountId, profileId) => {
      realtime.publish(
        "playback",
        { kind: "mixesReady", profileId },
        { kind: "accounts", accountIds: [accountId] },
      );
    },
    household: async (accountId) =>
      db
        .select({ id: viewerProfile.id, name: viewerProfile.name })
        .from(viewerProfile)
        .where(eq(viewerProfile.userId, accountId)),
    suggest: async (material) =>
      buildSuggestedMixes({
        ...material,
        blocked: (await musicServices.preferences
          ?.read(material.profileId)
          .then((chosen) => ({ artists: chosen.blockedArtists, genres: chosen.blockedGenres }))
          .catch(() => undefined)) ?? { artists: [], genres: [] },
        sources: {
          findArtist: (name) => findDeezerArtist(musicWeb, name),
          related: async (artist) => {
            const { lastFmKey } = await settings.read();

            return lastFmKey === ""
              ? (await readDeezerRelatedArtists(musicWeb, artist.id, DEEZER_RELATED)).map(
                  (one) => one.name,
                )
              : readLastFmSimilarArtists(musicWeb, lastFmKey, artist.name, DEEZER_RELATED);
          },
          topSongs: (artistId) => readDeezerTopSongs(musicWeb, artistId, DEEZER_TOP_SONGS),
          albumSongs: (artist, title) => readDeezerAlbumSongs(musicWeb, artist, title),
          genreSongs: async (appleGenre) => {
            const country = (await settings.read()).certificationRegion.toLowerCase();

            return (await readAppleChart(musicWeb, country, appleGenre, "songs")).map((song) => ({
              title: song.title,
              artist: song.artist,
              album: song.album,
              coverUrl: song.artworkUrl,
            }));
          },
          playlistSongs: (words) => readDeezerPlaylistSongs(musicWeb, words, PLAYLIST_SONGS_READ),
          newRecords: async () =>
            (await discovery.musicReleases())
              .filter((release) => release.isOut)
              .map((release) => ({
                artist: release.title.subtitle ?? "",
                title: release.title.title,
              })),
        },
      }),
  }),
  editors: createEditorsShelves({
    readApple: (country) => readAppleEditorsShelves(musicWebNow, country),
    readDeezer: () => readDeezerEditorsShelf(musicWebNow, EDITORS_PLAYLISTS),
    readCountry: async () => (await settings.read()).certificationRegion,
    file: createEditorsShelvesFile(join(env.IMAGE_CACHE_DIR, "music-catalogue", "editors.json")),
    onRead: (shelves, playlists) => {
      log.info(
        "music",
        `catalogue playlists: read ${shelves.toString()} rows of ${playlists.toString()} playlists`,
      );
    },
    readLeadArtist: async (playlist) => {
      const list =
        playlist.source === "apple"
          ? learnCoversOf(await readApplePlaylist(musicWeb.soon ?? musicWeb, playlist.url))
          : await readDeezerPlaylist(musicWeb.soon ?? musicWeb, playlist.url);

      return list === null ? null : pictureLeadOf(playlist.title, list);
    },
    readCover: async (playlist) => {
      if (playlist.chart !== null) {
        await chartPicture(playlist.chart);
      }
    },
  }),
  flagCovers,
  cityPictures,
  topSongs: readTopSongs,
  previews: songPreviews,
  stories: createArtistStories(musicWebNow, {
    findArtist: async (name) =>
      foundOnMusicBrainz.keep(`artist-name:${name}`, () =>
        findArtistOnMusicBrainz(musicWebNow, name),
      ),
    readAlbums: async (musicBrainzId) =>
      (
        await described.keep(`artist:${musicBrainzId}`, () =>
          describeMusicForRequest(musicBrainzId, "artist", ALBUM_PAGES_SHOWN),
        )
      )?.albums ?? null,
    readBio: async (musicBrainzId) =>
      artistBios.keep(musicBrainzId, () => findArtistBio(musicWebNow, musicBrainzId)),
  }),
  corrections: createAlbumCorrections({
    store: musicStore,
    web: musicWebNow,
    artwork: musicArtwork,
  }),
  merges: createArtistMerges({
    store: musicStore,
    web: musicWebNow,
    readAgain: (libraryId, paths) => jobs.enqueue(READ_AGAIN_JOB, { libraryId, paths }),
  }),
  pictures: cataloguePictures,
  playlists: musicPlaylists,
  imports: createPlaylistImports({
    playlists: musicPlaylists,
    store: createDatabasePlaylistImportStore(db),
    listenBrainz: (user) => readListenBrainzPlaylists(musicWebNow, user),
    coverOf: async (source) => {
      if (source.kind !== "apple" && source.kind !== "deezer") {
        return null;
      }

      const shown = await musicServices.editors?.find(source.url);

      if (shown === null || shown === undefined) {
        return null;
      }

      if (shown.chart !== null) {
        const picture = await chartPicture(shown.chart);

        return picture === null ? null : { body: picture, contentType: "image/jpeg" };
      }

      const face =
        shown.leadArtist === null
          ? null
          : await cataloguePictures.artistPicture(shown.leadArtist, null);

      return face === null
        ? null
        : { body: new Uint8Array(face.body), contentType: face.contentType };
    },
    read: async (source) => {
      if (source.kind === "file") {
        return readPlaylistFile(source.fileName, source.text);
      }

      if (source.kind === "listenbrainz") {
        return readListenBrainzPlaylist(musicWebNow, source.playlistId);
      }

      if (source.kind === "spotify") {
        return readSpotifyPlaylist(musicWebNow, source.url);
      }

      if (source.kind === "apple") {
        return cataloguePictures.whileListRead(
          (async () => {
            const list = learnCoversOf(await readApplePlaylist(musicWebNow, source.url));

            songPreviews.warm(list?.songs ?? []);

            if (list !== null) {
              void leadOpenedEditorsPlaylist(source.url, list).catch(() => undefined);
            }

            return list;
          })(),
        );
      }

      if (source.kind === "deezer") {
        const list = await readDeezerPlaylist(musicWebNow, source.url);

        if (list !== null) {
          void leadOpenedEditorsPlaylist(source.url, list).catch(() => undefined);
        }

        return list;
      }

      const { lastFmKey, youTubeKey } = await settings.read();

      if (source.kind === "youtube") {
        return youTubeKey === ""
          ? "noKey"
          : readYouTubePlaylist(musicWebNow, youTubeKey, source.url);
      }

      return lastFmKey === ""
        ? "noKey"
        : readLastFmTracks(musicWebNow, lastFmKey, source.user, source.list);
    },
  }),
  devices: createMusicDevices({
    presence,
    onChanged: (accountId) => {
      realtime.publish(
        "playback",
        { kind: "musicDevicesChanged" },
        { kind: "accounts", accountIds: [accountId] },
      );
      realtime.publish("sessions", { changed: true }, { kind: "everyone" });
    },
    plays: {
      now: () => Date.now(),
      ...pluginsHearPlays<MusicNowPlaying>((report) => report.trackId),
      onStarted: (play) => {
        const { profileId } = play.device;

        if (profileId !== null && play.report.from !== null) {
          void musicPlayedFrom.record(profileId, play.report.from).catch(() => undefined);
        }

        inTurnPerDevice(play.device.clientId, async () => {
          const described = await describeListening(play);

          if (described !== null) {
            await events.publish({ event: "playback.started", data: described });
          }
        });
      },
      onStopped: (play, reached) => {
        const { profileId } = play.device;
        const heardEnough =
          reached.positionSeconds >=
          Math.min(PLAY_COUNTS_AFTER_SECONDS, reached.durationSeconds / 2);

        if (profileId !== null && heardEnough) {
          void musicPlays.record(profileId, play.report.trackId).catch(() => undefined);
        }

        inTurnPerDevice(play.device.clientId, async () => {
          const described = await describeListening(play);

          if (described !== null) {
            await events.publish({ event: "playback.stopped", data: { ...described, ...reached } });
          }
        });
      },
    },
  }),
  stream: (file, rendition, range) => {
    const linked = readLinkedAddress(file.path);

    if (linked !== null) {
      return streamLinkedTrack(linkedAsker, linked, rendition, range);
    }

    return rendition.kind === "original"
      ? transcoder.readFile(file.path, range)
      : transcoder.readAudioRendition(file.path, rendition.kbps, range);
  },
  readImage: async (path) => {
    if (readLinkedAddress(path) !== null) {
      return readLinkedBytes(linkedAsker, path);
    }

    const bytes = await readFile(path).catch(() => null);

    return bytes === null ? null : new Uint8Array(bytes);
  },
};

const MIXES_MADE_AFTER_MS = 60_000;

const A_DAY_MS = 86_400_000;

/**
 * Makes today's mixes for every profile, so the "Made for" rows and the stations are ready before
 * anybody opens the audio page rather than made while they wait. Each is made with every locked
 * library kept out, since what is made is kept for the day whoever asks next.
 */
const makeEveryonesMixes = async (): Promise<void> => {
  const locked = Object.keys(await readLibraryLocks(settings));
  const profiles = await db
    .select({ id: viewerProfile.id, accountId: viewerProfile.userId })
    .from(viewerProfile);

  for (const profile of profiles) {
    await musicServices.mixes?.prepare({
      kind: "account",
      accountId: profile.accountId,
      profileId: profile.id,
      isAdministrator: (await permissions.resolve(profile.accountId)).has(ADMINISTRATOR),
      ...(locked.length === 0 ? {} : { lockedLibraries: locked }),
    });
  }
};

/**
 * Makes everyone's mixes now, and again each time a new day's are due.
 */
const keepMakingMixes = (): void => {
  void makeEveryonesMixes()
    .catch((error: Error) => {
      log.warn("playback", `making today's mixes failed: ${error.message}`);
    })
    .finally(() => {
      setTimeout(keepMakingMixes, A_DAY_MS - (Date.now() % A_DAY_MS) + MIXES_MADE_AFTER_MS);
    });
};

setTimeout(keepMakingMixes, MIXES_MADE_AFTER_MS);

/**
 * Finds intros, outros and recaps across a library's already-scanned files from their named
 * chapters and, unless only chapters are asked for, by listening for what each season shares.
 *
 * @param libraryId - The library to work through.
 * @param jobId - The job to report progress against.
 * @param isChaptersOnly - Whether only the chapters are read, as after a film library's scan.
 */
const runDetectSegments = async (
  libraryId: string,
  jobId: string,
  isChaptersOnly: boolean,
): Promise<void> => {
  const marked = await detectLibrarySegments({
    correlationId: jobId,
    libraryId,
    chapterProviders: [createChapterSegmentProvider()],
    providers: segmentProviders,
    creditProviders: creditProviders,
    isChaptersOnly,
    segments: segmentService,
    listCandidates: async (id) => {
      const chaptersRead = new Set(
        (
          await db
            .select({ mediaId: mediaItemJob.mediaItemId })
            .from(mediaItemJob)
            .innerJoin(mediaItem, eq(mediaItem.id, mediaItemJob.mediaItemId))
            .where(and(eq(mediaItem.libraryId, id), eq(mediaItemJob.kind, READ_CHAPTERS_MARK)))
        ).map((row) => row.mediaId),
      );
      const creditsLookedFor = new Set(
        (
          await db
            .select({ mediaId: mediaItemJob.mediaItemId })
            .from(mediaItemJob)
            .innerJoin(mediaItem, eq(mediaItem.id, mediaItemJob.mediaItemId))
            .where(and(eq(mediaItem.libraryId, id), eq(mediaItemJob.kind, DETECTED_CREDITS_MARK)))
        ).map((row) => row.mediaId),
      );
      const rows = await db
        .select({
          mediaId: mediaItem.id,
          path: mediaItem.path,
          durationSeconds: mediaItem.durationSeconds,
          seriesId: mediaItem.seriesId,
          seasonNumber: mediaItem.seasonNumber,
          extraKind: mediaItem.extraKind,
          chapters: mediaItem.chapters,
          container: mediaItem.container,
          bitrateKbps: mediaItem.bitrateKbps,
          completedAt: mediaItemJob.completedAt,
        })
        .from(mediaItem)
        .leftJoin(
          mediaItemJob,
          and(
            eq(mediaItemJob.mediaItemId, mediaItem.id),
            eq(mediaItemJob.kind, DETECT_SEGMENTS_JOB),
          ),
        )
        .where(and(eq(mediaItem.libraryId, id), isStillThere()));

      return rows.map((row) => ({
        mediaId: row.mediaId,
        path: row.path,
        durationSeconds: row.durationSeconds,
        seriesId: row.seriesId,
        seasonNumber: row.seasonNumber,
        isExtra: row.extraKind !== null,
        isComplete: row.completedAt !== null,
        isCreditsComplete: creditsLookedFor.has(row.mediaId),
        isChaptersRead: chaptersRead.has(row.mediaId),
        probe: {
          container: row.container,
          durationSeconds: row.durationSeconds,
          bitrateKbps: row.bitrateKbps,
          video: null,
          audioStreams: [],
          subtitleStreams: [],
          chapters: VideoChapterListSchema.catch([]).parse(row.chapters),
        },
      }));
    },
    markChaptersRead: (mediaId) => markJobComplete(db, mediaId, READ_CHAPTERS_MARK),
    markComplete: (mediaId) => markJobComplete(db, mediaId, DETECT_SEGMENTS_JOB),
    markCreditsComplete: (mediaId) => markJobComplete(db, mediaId, DETECTED_CREDITS_MARK),
    onProblem: (provider, reason) => {
      log.warn("scanner", `segments: ${provider}: ${reason.message}`);
    },
    onProgress: (processed, total) => {
      jobs.reportProgress(jobId, toMessage("server.jobs.phase.segments"), processed, total);
    },
    isCancelled: () => jobs.isCancelled(jobId),
  });

  if (marked > 0) {
    log.info("scanner", `marked segments on ${marked.toString()} item(s)`);
  }
};

/**
 * Wraps a job that runs against one library so a single schedule can fire it against every library
 * there is. Which libraries those are is decided when it runs rather than when the schedule was set,
 * so a library added last week is included without anybody rescheduling anything.
 *
 * @param run - The work to do for one library.
 * @param kinds - The kinds of library the work applies to, or every kind when left out.
 * @returns A handler that does it for all of them.
 */
const scheduleAcrossLibraries =
  (
    run: (libraryId: string) => Promise<{ jobId: string; state: string } | null>,
    kinds?: LibraryKind[],
  ) =>
  async (): Promise<void> => {
    const libraries = await libraryService.list(asTheServer);

    await Promise.all(
      libraries
        .filter((library) => kinds === undefined || kinds.includes(library.kind))
        .filter((library) => readLinkedAddress(library.path) === null)
        .map((library) => run(library.id)),
    );
  };

const libraryWork = createWorkLock();

const librariesAcrossProcesses = createDatabaseWorkLock({
  sessions: { connect: () => openLockSession(pool) },
});

const webhookSubscriptions = createDatabaseWebhookStore(db);

const linkStore = withLinkingNews(createDatabaseLinkStore(db), () => {
  realtime.publish("linking", { changed: true }, { kind: "everyone" });
});

const linkPeers = createPeerClient();

const linkService = createLinkService({
  store: linkStore,
  settings: linkSettingsOf(settings),
  address: env.BETTER_AUTH_URL,
  defaultName: t("common.valence"),
  peers: linkPeers,
});

const linkSharingStore = createDatabaseLinkSharingStore(db);

const linkPeople = createPersonScope();

const linkedAsker = createLinkedAsker({
  linking: linkService,
  sharing: linkSharingStore,
  peers: linkPeers,
  people: linkPeople,
});

const linkedTitleOf = createLinkedTitleReader(db);

const serverPictures = createServerPictures(join(env.PROFILE_IMAGE_DIR, "servers"));

const livePictures = createServerPictures(join(env.PROFILE_IMAGE_DIR, "live"), false);

for (const pictures of [serverPictures, livePictures]) {
  await pictures.upgrade((name, reason) => {
    log.error(
      "server",
      `pictures: ${name} could not be read, so it will not be shown until a new picture is uploaded — ${reason.message}`,
    );
  });
}

const tellLinkedOfChange = createChangeTeller({
  links: linkStore,
  sharing: linkSharingStore,
  linking: linkService,
  peers: linkPeers,
});

const catalogueSync = createCatalogueSync({
  db,
  linking: linkService,
  links: linkStore,
  peers: linkPeers,
  pictures: serverPictures,
  warn: (message) => {
    log.warn("server", message);
  },
});

const liveRoutes = createLiveRoutes(env.LIVE_TV_PROXY);

const RADIO_DIRECTORY_KEPT_MS = 60 * 60 * 1000;

const radioFound = createAnswerKeeper<RadioStation[]>(RADIO_DIRECTORY_KEPT_MS);

const radioBrowsed = createAnswerKeeper<RadioBrowse>(24 * RADIO_DIRECTORY_KEPT_MS);

const radio: RadioOptions = {
  store: createDatabaseRadioStore(db),
  relay: createRadioRelay({
    fetcher: createPublicOnlyFetch(fetch),
    userAgent: `Valence/${SERVER_VERSION} ( https://github.com/ValenceOSS/Valence )`,
  }),
  search: (search) =>
    radioFound.keep(JSON.stringify(search), () => readRadioBrowser(musicWebNow, search)),
  browse: () => radioBrowsed.keep("browse", () => readRadioBrowse(musicWebNow)),
  iconDirectory: join(env.PROFILE_IMAGE_DIR, "..", "radio-icons"),
};

const AUDIOBOOKS_KEPT_MS = 24 * 60 * 60 * 1000;

const AUDIOBOOK_SHELVES_KEPT_MS = 60 * 60 * 1000;

const AUDIOBOOKS_LISTENED_LOOKED_AT = 100;

const OWNED_AUDIOBOOKS_LOOKED_AT = 5000;

const AUDIBLE_MATCHES_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

const audibleFound = createAnswerKeeper<AudibleBook | null>(AUDIOBOOKS_KEPT_MS, {
  stored: {
    answers: answersUnder("audible-found", diskAnswers),
    schema: AudibleBookSchema.nullable(),
    livesForMs: AUDIBLE_MATCHES_KEPT_MS,
  },
});

const audibleLists = createAnswerKeeper<AudibleBook[]>(AUDIOBOOKS_KEPT_MS, {
  stored: {
    answers: answersUnder("audible-lists", diskAnswers),
    schema: z.array(AudibleBookSchema),
    livesForMs: AUDIOBOOKS_KEPT_MS,
  },
});

const audiobookShelves = createAnswerKeeper<AudiobookDiscovery>(AUDIOBOOK_SHELVES_KEPT_MS);

const audiobookRequestKeys = createAnswerKeeper<number | null>(AUDIOBOOKS_KEPT_MS);

const openLibraryAuthors = createAnswerKeeper<OpenLibraryBook[]>(AUDIOBOOKS_KEPT_MS);

const hardcoverFetch = createPacedFetch(createPublicOnlyFetch(fetch), {
  burst: HARDCOVER_BURST,
  everyMs: HARDCOVER_EVERY_MS,
});

const hardcoverTrending =
  createAnswerKeeper<{ title: string; author: string | null }[]>(AUDIOBOOK_SHELVES_KEPT_MS);

const audiobookPreferences = createDatabaseAudiobookPreferenceStore(db);

/**
 * Which of Audible's stores this server reads, from the country it is set to.
 *
 * @returns The store.
 */
const audibleMarket = async (): Promise<AudibleMarket> =>
  audibleMarketOf((await settings.read()).certificationRegion);

/**
 * Every book of a series Audible sells, from this server's store, kept for a day.
 *
 * @param seriesAsin - The series.
 * @param web - How to ask: a page's way by default, the background's for a job.
 * @returns Its books in order.
 */
const audibleSeries = async (
  seriesAsin: string,
  web: MusicWeb = musicWebNow,
): Promise<AudibleBook[]> => {
  const market = await audibleMarket();

  return audibleLists.keep(`${market.host}:series:${seriesAsin}`, () =>
    readAudibleSeriesBooks(web, market, seriesAsin),
  );
};

/**
 * Finds a book on Audible by its title and author, from this server's store, kept on disk for a
 * week: by the whole title, then by each part of it either side of a colon, as stores file a book
 * under either.
 *
 * @param title - The title.
 * @param author - Who wrote it, where known.
 * @returns The book, or null where Audible has none like it.
 */
const findOnAudible = async (title: string, author: string | null): Promise<AudibleBook | null> => {
  const market = await audibleMarket();

  return audibleFound.keep(`${market.host}:find:${bookKeyOf(title, author)}`, async () => {
    const tries = [
      ...new Set(
        [title, ...title.split(":")].map((part) => part.trim()).filter((part) => part !== ""),
      ),
    ];

    for (const tried of tries) {
      const found = await readAudibleBooks(musicWebNow, {
        market,
        title: tried,
        ...(author === null ? {} : { author }),
        limit: 10,
        order: "relevance",
      });
      const same = found.find((book) =>
        isSameBook({ title, author }, { title: book.title, author: book.authors[0] }),
      );

      if (same !== undefined) {
        return same;
      }
    }

    return null;
  });
};

/**
 * Forgets one profile's shelves, so what it just asked for shows the next time they are read.
 *
 * @param profileId - The profile.
 */
const forgetShelvesOf = (profileId: string): void => {
  audiobookShelves.forgetWhere((key) => key === profileId);
};

const audiobookDiscovery: AudiobookDiscoveryService = {
  discover: (viewer, profileId) =>
    audiobookShelves.keep(profileId, async () => {
      const market = await audibleMarket();
      const { hardcoverKey } = await settings.read();
      const lists = (key: string, read: () => Promise<AudibleBook[]>) =>
        audibleLists.keep(`${market.host}:${key}`, read);

      return createAudiobookDiscovery({
        owned: async () =>
          (await bookService.find(viewer, { limit: OWNED_AUDIOBOOKS_LOOKED_AT })).filter(
            (book) => book.hasAudio === true,
          ),
        listened: () => bookService.listListening(viewer, profileId, AUDIOBOOKS_LISTENED_LOOKED_AT),
        preferences: await audiobookPreferences.read(profileId),
        find: findOnAudible,
        series: async (seriesAsin) => audibleSeries(seriesAsin),
        similar: (asin) =>
          lists(`similar:${asin}`, () => readAudibleSimilar(musicWebNow, market, asin)),
        byAuthor: (name) =>
          lists(`author:${name}`, () =>
            readAudibleBooks(musicWebNow, { market, author: name, limit: 40, order: "relevance" }),
          ),
        byNarrator: (name) =>
          lists(`narrator:${name}`, () =>
            readAudibleBooks(musicWebNow, {
              market,
              narrator: name,
              limit: 40,
              order: "relevance",
            }),
          ),
        trending: async () => {
          if (hardcoverKey === "") {
            return lists("trending", () =>
              readAudibleBooks(musicWebNow, { market, order: "bestSellers", limit: 50 }),
            );
          }

          const reading = await hardcoverTrending.keep("trending", () =>
            readHardcoverTrending(hardcoverFetch, hardcoverKey, Date.now()),
          );
          const found = await Promise.all(
            reading.map((book) => findOnAudible(book.title, book.author)),
          );

          return found.flatMap((book) => (book === null ? [] : [book]));
        },
        openLibraryByAuthor: (name) =>
          openLibraryAuthors.keep(name, async () =>
            (await searchOpenLibrary(musicWebNow, name)).filter(
              (book) => book.author !== null && bookKeyOf("", book.author) === bookKeyOf("", name),
            ),
          ),
        now: Date.now(),
      });
    }),
  requestKey: (title, author) =>
    audiobookRequestKeys.keep(bookKeyOf(title, author), async () => {
      const wanted = bookKeyOf(title, author);
      const found = await searchOpenLibrary(
        musicWebNow,
        author === null ? title : `${title} ${author}`,
      );

      return (
        (found.find((book) => bookKeyOf(book.title, book.author) === wanted) ?? found[0] ?? null)
          ?.openLibraryId ?? null
      );
    }),
  preferences: (profileId) => audiobookPreferences.read(profileId),
  follow: async (profileId, follow) => {
    await audiobookPreferences.follow(profileId, follow);
    forgetShelvesOf(profileId);
  },
  unfollow: async (profileId, kind, key) => {
    await audiobookPreferences.unfollow(profileId, kind, key);
    forgetShelvesOf(profileId);
  },
  hide: async (profileId, hidden) => {
    await audiobookPreferences.hide(profileId, hidden);
    forgetShelvesOf(profileId);
  },
  unhide: async (profileId, kind, key) => {
    await audiobookPreferences.unhide(profileId, kind, key);
    forgetShelvesOf(profileId);
  },
};

const PODCAST_FEEDS_KEPT_MS = 30 * 60 * 1000;

const podcastFeeds = createAnswerKeeper<PodcastFeed | null>(PODCAST_FEEDS_KEPT_MS);

const podcastsFound = createAnswerKeeper<PodcastShow[]>(PODCAST_FEEDS_KEPT_MS);

const podcastShows = createAnswerKeeper<PodcastShow | null>(24 * PODCAST_FEEDS_KEPT_MS);

const podcasts = createPodcasts({
  store: createDatabasePodcastStore(db),
  search: (term) =>
    podcastsFound.keep(`search:${term}`, () => searchApplePodcasts(musicWebNow, term)),
  chart: async (genre) => {
    const country = (await settings.read()).certificationRegion;

    return podcastsFound.keep(`chart:${country}:${genre ?? "all"}`, () =>
      readApplePodcastChart(musicWebNow, country, genre),
    );
  },
  lookup: (appleId) => podcastShows.keep(appleId, () => lookupApplePodcast(musicWebNow, appleId)),
  feed: (feedUrl) => podcastFeeds.keep(feedUrl, () => readPodcastFeed(musicWebNow, feedUrl)),
});

const liveTvService = createLiveTvService({
  store: createDatabaseLiveTvStore(db),
  routes: liveRoutes,
  fetcher: liveRoutes.readings,
  userAgent: valenceUserAgent(SERVER_VERSION),
  warn: (message) => {
    log.warn("server", message);
  },
});

/**
 * Where a viewer reads a live channel the media service is making.
 *
 * @param liveId - The channel's id in the media service.
 * @returns Its playlist's address on this server.
 */
const transcodedManifestOf = (liveId: string): string =>
  `/api/live/session/${encodeURIComponent(liveId)}/index.m3u8`;

const liveTv: LiveTvOptions = {
  service: liveTvService,
  relay: createLiveRelay(),
  iptvOrg: createIptvOrgCatalogue(),
  routes: liveRoutes,
  pictures: livePictures,
  startTranscoded: async (channel, proxy, keepsEverything = false) => {
    const liveId =
      (await transcoder.startLive?.(channel.streamUrl, {
        userAgent: channel.userAgent,
        referrer: channel.referrer,
        proxy,
        ...(keepsEverything ? { keepsEverything } : {}),
      })) ?? null;

    return liveId === null ? null : transcodedManifestOf(liveId);
  },
  joinTranscoded: async (channel, roomFor = null, leaving = null, viewer = null) => {
    const joined =
      (await transcoder.joinLive?.(channel.streamUrl, roomFor, leaving, viewer)) ?? null;

    return joined === null
      ? null
      : {
          manifestUrl: joined.id === null ? null : transcodedManifestOf(joined.id),
          others: joined.others,
        };
  },
  readTranscoded: async (liveId, name, viewer = null) =>
    (await transcoder.readLiveFile?.(liveId, name, viewer)) ?? null,
};

const parties = createPartyRegistry(() => randomUUID());

const partyRelay = createPartyRelayHub();

const partyBinding: PartyBinding = {
  registry: parties,
  tell: (connectionIds, payload) => {
    partyRelay.tell(connectionIds.filter(partyRelay.isPeer), payload);
    realtime.publish("party", payload, {
      kind: "connections",
      connectionIds: connectionIds.filter((id) => !partyRelay.isPeer(id)),
    });
  },
  ask: ({ party, byName, byAccountId, byProfileId, profileId }) => {
    void askSomebodyToTheParty(
      party,
      { name: byName, accountId: byAccountId, profileId: byProfileId },
      profileId,
    );
  },
};

const partyRelayClient = createPartyRelayClient({
  asker: linkedAsker,
  people: linkPeople,
  linkedTitleOf,
  warn: (message) => {
    log.warn("server", message);
  },
});

let openDeliveries: ((subscriptionId: string, payload: string) => Promise<void>) | null = null;

const webhookEvents = createWebhookEventBus({
  subscriptions: webhookSubscriptions,
  enqueue: async (subscriptionId, payload) => {
    if (openDeliveries === null) {
      throw new Error("the delivery queue was not open yet");
    }

    await openDeliveries(subscriptionId, payload);
  },
  onProblem: (reason) => {
    log.error("server", `events: ${reason}`);
  },
});

const events: EventBus = {
  publish: (occurrence) => {
    running.plugins?.dispatch(occurrence);

    return webhookEvents.publish(occurrence);
  },
};

const notifications = createDatabaseNotificationStore(db);

const phones = {
  relay: createPushRelay({ settings, address: env.VALENCE_PUSH_RELAY_URL }),
  deliveries: createPushDeliveries(),
};

/**
 * The identity push services check this server by, made on first need and then kept. Generated here
 * rather than configured, because the keys mean nothing outside this server and asking an operator
 * to make a key pair before they can be told about new films would be a poor trade.
 */
const readPushKeys = async (): Promise<VapidKeys> => {
  const held = await settings.read();

  if (held.pushPublicKey !== "" && held.pushPrivateKey !== "") {
    return { publicKey: held.pushPublicKey, privateKey: held.pushPrivateKey };
  }

  const made = webPush.generateVAPIDKeys();

  await settings.write({ pushPublicKey: made.publicKey, pushPrivateKey: made.privateKey });

  return { publicKey: made.publicKey, privateKey: made.privateKey };
};

/**
 * Tells the media service where sessions may be placed, as the settings now say.
 */
const placeDevices = (): Promise<void> =>
  sendPlacement(
    () => settings.read(),
    transcoder,
    (line) => {
      log.warn("transcoder", line);
    },
  );

const transcoderWatch = createReachabilityWatch({
  onLost: () => {
    log.warn("transcoder", "transcoder: stopped answering");

    void events.publish({
      event: "transcoder.unreachable",
      data: {
        reason: t("server.main.transcoderDidNotAnswer", {
          address: env.TRANSCODER_URL,
        }),
      },
    });
  },
  onRegained: () => {
    log.info("transcoder", "transcoder: answering again");

    void placeDevices();

    void events.publish({ event: "transcoder.reachable", data: {} });
  },
});

const requestsSetup = readRequestsSetup(env.REQUESTS_URL, env.REQUESTS_SECRET);

if (requestsSetup.kind === "incomplete") {
  log.warn(
    "requests",
    `requesting is left off, since ${requestsSetup.missing} is missing or too short; it needs REQUESTS_URL and a REQUESTS_SECRET of at least 32 characters`,
  );
}

const requestsClient =
  requestsSetup.kind === "on"
    ? createRequestsClient({ address: requestsSetup.address, secret: requestsSetup.secret, fetch })
    : null;

if (requestsClient !== null) {
  const requestsConsole = createConsoleIntake(log, "requests");

  setInterval(() => {
    void requestsClient.readConsole().then((answer) => {
      if (answer.kind === "answered") {
        requestsConsole.take(answer.value.lines);
      }
    });
  }, READS_THE_REQUESTS_CONSOLE_EVERY_MS).unref();
}

/**
 * Tells the requests service what every household and profile is called now, so the requests it
 * keeps name whoever asked as they are called today rather than as they were called when they asked,
 * and hand a removed profile's asks back to its account.
 */
const tellRequestsWhoIsWho = async () => {
  if (requestsClient === null) {
    return;
  }

  const households = await db
    .select({ id: user.id, name: user.name, household: userProfile.displayName })
    .from(user)
    .leftJoin(userProfile, eq(userProfile.userId, user.id));
  const profiles = await db
    .select({
      profileId: viewerProfile.id,
      userId: viewerProfile.userId,
      name: viewerProfile.name,
      isOwner: viewerProfile.isOwner,
    })
    .from(viewerProfile);
  const told = await requestsClient.renameAskers(
    households.map((row) => ({
      id: row.id,
      name: householdNameOf({
        ...row,
        profiles: profiles.filter((profile) => profile.userId === row.id),
      }),
    })),
    profiles.map((profile) => ({ profileId: profile.profileId, name: profile.name })),
  );

  if (told.kind === "answered" && told.value > 0) {
    log.info("requests", `renamed whoever asked in ${told.value.toString()} requests`);
  }

  if (told.kind !== "answered") {
    log.warn("requests", "the requests service was not told what accounts are called now");
  }
};

/**
 * Tells the requests service what every account is called now, without waiting for it, and says so
 * if it could not be told.
 */
const tellRequestsWhoIsWhoLater = () => {
  void tellRequestsWhoIsWho().catch((error: Error) => {
    log.warn(
      "requests",
      `the requests service was not told what accounts are called now — ${error.message}`,
    );
  });
};

const streamMeter = createStreamMeter();

setInterval(() => {
  streamMeter.sample(Date.now());
}, MEASURES_STREAMING_EVERY_MS).unref();

const requestsUse =
  requestsSetup.kind === "on" && requestsClient !== null
    ? createRequestsUseWatch({ read: () => requestsClient.readUse() })
    : null;

const readApiCpu = createCpuMeter({
  read: () => {
    const used = process.cpuUsage();

    return used.user + used.system;
  },
});
let apiCpuPercent: number | null = null;

setInterval(() => {
  void readApiCpu().then((percent) => {
    apiCpuPercent = percent;
  });
}, MEASURES_THIS_PROCESS_EVERY_MS).unref();

/**
 * What the media service cannot see for itself, as it stands now.
 *
 * @returns This process's figures and the requests service's.
 */
const valenceUseNow = () => ({
  requests: requestsUse?.current() ?? null,
  apiCpuPercent,
  streamedBytesPerSecond: streamMeter.bytesPerSecond(),
});

const requests =
  requestsSetup.kind === "on" && requestsClient !== null
    ? createRequestsMonitor({
        address: requestsSetup.address,
        client: requestsClient,
        onLost: (reason, problemCode) => {
          log.warn("requests", `the requests service stopped answering — ${reason.message}`);

          void events.publish({
            event: "requests.unreachable",
            data: { reason: reason.message, docs: docsFor(problemCode) },
          });
        },
        onRegained: () => {
          log.info("requests", "the requests service is answering again");

          void events.publish({ event: "requests.reachable", data: {} });
        },
        onAnswering: tellRequestsWhoIsWhoLater,
        onVpnDown: (reason, problemCode) => {
          log.warn("requests", `the VPN is down — ${reason.message}`);

          void events.publish({
            event: "requests.vpnDown",
            data: { reason: reason.message, docs: docsFor(problemCode) },
          });
        },
        onVpnUp: (vpn) => {
          log.info("requests", "the VPN is up");

          void events.publish({
            event: "requests.vpnUp",
            data: { publicAddress: vpn.publicAddress, country: vpn.country },
          });
        },
        onIndexerFailing: ({ name, problem, problemCode }) => {
          log.warn("requests", `the indexer ${name} keeps failing — ${problem.message}`);

          void events.publish({
            event: "requests.indexerFailing",
            data: { name, problem: problem.message, docs: docsFor(problemCode) },
          });
        },
        onIndexerWorking: ({ name }) => {
          log.info("requests", `the indexer ${name} is working again`);

          void events.publish({ event: "requests.indexerWorking", data: { name } });
        },
      })
    : null;

const jobDefinitions = jobDefinitionsFor(requests !== null);

const diskWatch = createDiskPressureWatch({
  onLow: (disk) => {
    log.warn("server", `disk: ${disk.mountPoint} is running out of room`);

    void events.publish({ event: "disk.low", data: disk });
  },
  onRecovered: (disk) => {
    log.info("server", `disk: ${disk.mountPoint} has room again`);

    void events.publish({ event: "disk.recovered", data: disk });
  },
});

/**
 * Everywhere Valence writes: the library folders and the image cache. This is what the disk warnings are
 * measured against, since a filesystem filling up only matters where something is filling it.
 */
const pathsValenceWritesTo = async (): Promise<string[]> => [
  ...(await libraryService.list(asTheServer)).map((entry) => entry.path),
  env.IMAGE_CACHE_DIR,
];

const catalogueWatch = createReachabilityWatch({
  onLost: () => {
    void events.publish({ event: "catalogue.unreachable", data: {} });
  },
  onRegained: () => {
    void events.publish({ event: "catalogue.reachable", data: {} });
  },
});

const jobHealth = createJobHealthWatch({
  onStalled: ({ kind, failures, everSucceeded, reason }) => {
    const label = labelForQueue(kind);

    log.error(
      "jobs",
      everSucceeded
        ? `${label.message} has failed every time it has run since it last worked — ${failures.toString()} attempts, most recently: ${reason.message}`
        : `${label.message} has never once succeeded — ${failures.toString()} attempts, most recently: ${reason.message}`,
    );

    void events.publish({
      event: "job.stalled",
      data: { kind, label: label.message, failures, everSucceeded, reason: reason.message },
    });
  },
  onWorking: (kind) => {
    const label = labelForQueue(kind);

    log.info("jobs", `${label.message} has run without failing.`);

    void events.publish({ event: "job.working", data: { kind, label: label.message } });
  },
});

const SCHEDULE_TRIGGER_SUFFIX = ".scheduled";

/**
 * Names the library a job was about, so that a delivery says "Movies" rather than the identifier the
 * queue happens to carry. A subject that is not a library, or one that has since been deleted, has
 * no name and is reported as none rather than as a bare identifier.
 *
 * @param subject - What the job was about, as the queue recorded it.
 * @returns The library's name, or nothing.
 */
const nameOfLibrary = async (subject: string | null): Promise<string | null> =>
  subject === null
    ? null
    : ((await libraryService.list(asTheServer)).find((one) => one.id === subject)?.name ?? null);

/**
 * Announces a job that has ended, to whatever is subscribed.
 *
 * Says nothing about the job that does the announcing, which would announce its own announcements
 * for ever, and nothing about a schedule's trigger, which exists only to enqueue the real work and
 * would otherwise report every scan twice. Nor about anything finishing that `announcesCompletion`
 * judges not worth saying — though anything failing is still announced, whatever it is.
 *
 * @param finished - Which job ended, what it was about, and whether it succeeded.
 */
const announceFinishedJob = (finished: FinishedJob): void => {
  const { kind, jobId, subject, reason } = finished;

  if (kind === DELIVER_WEBHOOK_JOB || kind === RUN_PLUGIN_JOB) {
    return;
  }

  jobHealth.record(finished);

  if (kind.endsWith(SCHEDULE_TRIGGER_SUFFIX)) {
    return;
  }

  if (reason === null && !announcesCompletion(kind) && !finished.wasStopped) {
    return;
  }

  void (async () => {
    const about = {
      kind,
      label: labelForQueue(kind),
      jobId,
      subject,
      subjectName: await nameOfLibrary(subject),
    };

    if (reason === null && finished.wasStopped) {
      realtime.publish("jobs", { event: "stopped", ...about }, { kind: "everyone" });

      return;
    }

    await events.publish(
      reason === null
        ? { event: "job.completed", data: { ...about, label: about.label.message } }
        : {
            event: "job.failed",
            data: { ...about, label: about.label.message, reason: reason.message },
          },
    );

    realtime.publish(
      "jobs",
      reason === null ? { event: "completed", ...about } : { event: "failed", ...about, reason },
      {
        kind: "everyone",
      },
    );
  })().catch((error: Error) => {
    log.error("jobs", `could not say that ${kind} finished: ${error.message}`);
  });
};

const interrupted = await jobHistory.interruptRunning(
  toMessage("server.main.theServerRestartedWhileThisWas"),
);

if (interrupted > 0) {
  log.warn(
    "jobs",
    `${interrupted.toString()} job run(s) were still marked as running when the server started, so they were marked as stopped`,
  );
}

const jobEventLog = createJobEventLog(
  log,
  (kind) => JOB_DEFINITIONS.find((definition) => definition.kind === kind)?.label.message ?? kind,
);

const jobProgress = createProgressThrottle<JobProgressEntry>({
  everyMs: JOB_PROGRESS_EVERY_MS,
  now: () => Date.now(),
  schedule: createRealtimeClock(),
  pass: (entry) => {
    void jobHistory
      .recordProgress({
        id: entry.jobId,
        progress: { phase: entry.phase, processed: entry.processed, total: entry.total },
      })
      .catch(() => {});
    realtime.publish("jobs", { event: "progress", ...entry }, { kind: "everyone" });
  },
});

const jobsStartedSinceLooked = new Set<string>();

/**
 * Names a job for the log: its kind, and what it works on where it works on one thing.
 *
 * @param job - The job.
 * @returns Its name.
 */
const nameOfJob = (job: { kind: string; subject: string | null }): string =>
  job.subject === null ? job.kind : `${job.kind} (${job.subject})`;

const jobs = createJobQueue({
  db,
  pauses: createDatabaseJobPauseStore(db),
  perKind: {
    [PREPARE_DOWNLOAD_JOB]: { atOnce: 16, retries: 0 },
    [IMPORT_PLAN_JOB]: { atOnce: 1, retries: 0 },
    [IMPORT_RUN_JOB]: { atOnce: 1, retries: 0 },
    [SEND_TELEMETRY_JOB]: { atOnce: 1, retries: 0 },
    [RUN_PLUGIN_JOB]: { atOnce: 4, retries: 3, onePerSubject: true },
  },
  handlers: traceJobs(
    {
      [SCAN_LIBRARY_JOB]: async (jobId, payload) => {
        const parsed = ScanLibraryJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a scan job carried data Valence could not read.");

          return;
        }

        const { libraryId, force, runId, runOf } = parsed.data;
        const linkedFrom = (await libraryService.list(asTheServer)).find(
          (entry) => entry.id === libraryId,
        );
        const linked = linkedFrom === undefined ? null : readLinkedAddress(linkedFrom.path);

        if (linked !== null) {
          await catalogueSync.syncServer(linked.serverId);

          return;
        }

        await runLibraryWork(SCAN_LIBRARY_JOB, libraryId, payload, async () => {
          const libraries = await libraryService.list(asTheServer);
          const scanned = libraries.find((entry) => entry.id === libraryId);
          const isMusic = scanned?.kind === "music";

          await runScanPhases({
            work: {
              scan: () => libraryService.runScan(libraryId, force, jobId),
              lookUp: () =>
                isMusic ? lookUpMusic(libraryId, jobId, force === true) : Promise.resolve(),
            },
            isCancelled: () => jobs.isCancelled(jobId),
            onRead: async () => {
              await followUpReading(libraryService, libraryId, scanned?.kind);

              if (scanned !== undefined && isBookKind(scanned.kind)) {
                matchBookCovers(libraryId);
              }
            },
            onScanned: async (result) => {
              jobs.reportProgress(
                jobId,
                toMessage("server.main.addedAddedUpdatedUpdatedRemovedRemoved", {
                  added: result.added.toString(),
                  updated: result.updated.toString(),
                  removed: result.removed.toString(),
                }),
                1,
                1,
              );

              const libraryName = scanned?.name ?? t("common.aLibrary");
              const arrived = await sayWhatAScanChanged(
                libraryId,
                { name: libraryName, kind: scanned?.kind ?? "movies" },
                result,
              );

              const summarised = summariseArrivals(arrived, ARRIVED_TITLES_KEPT);

              scanRuns.record(runId ?? `${LONE_SCAN}:${jobId}`, runOf ?? 1, {
                libraryId,
                libraryName,
                ...result,
                arrived: summarised.listed,
                arrivedNotListed: summarised.notListed,
              });
            },
          });
          await matchDepartedRequests();
          await matchArrivedRequests();
        });
      },
      [SCAN_REQUEST_FOLDER_JOB]: async (jobId, payload) => {
        const parsed = ScanRequestFolderJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error(
            "jobs",
            "job queue: a request’s folder scan carried data Valence could not read.",
          );

          return;
        }

        const filed = parsed.data;

        await runLibraryWork(SCAN_REQUEST_FOLDER_JOB, filed.libraryId, payload, async () => {
          const result = await libraryService.runScanFolder(filed.libraryId, filed.folder, jobId);
          const scanned = (await libraryService.list(asTheServer)).find(
            (entry) => entry.id === filed.libraryId,
          );

          if (result === null || scanned === undefined) {
            log.warn("requests", `${filed.title} was filed into a library that is not there now`);

            return;
          }

          await sayWhatAScanChanged(filed.libraryId, scanned, result);

          if (scanned.kind === "music") {
            await lookUpMusic(filed.libraryId, jobId, false);
          } else {
            await followUpReading(libraryService, filed.libraryId, scanned.kind);
          }

          const { request } = filed;

          if (request === null) {
            jobs.reportProgress(
              jobId,
              toMessage("server.jobs.phase.added", { count: result.added }),
              1,
              1,
            );
            await matchArrivedRequests();

            return;
          }

          const catalogueId = request.musicBrainzId ?? request.tmdbId?.toString() ?? "";
          const mediaId =
            request.kind === "song"
              ? null
              : isMusicRequest(request.kind)
                ? request.musicBrainzId === null
                  ? null
                  : await tieRequestedAlbum(
                      requestedAlbums,
                      filed.libraryId,
                      request.musicBrainzId,
                      filed.folder,
                    )
                : isBookRequest(request.kind) ||
                    request.kind === "bookSeries" ||
                    request.tmdbId === null
                  ? null
                  : await libraryService.findByCatalogueId(
                      filed.libraryId,
                      request.kind,
                      request.tmdbId.toString(),
                    );

          jobs.reportProgress(
            jobId,
            mediaId === null
              ? toMessage("server.main.notFound")
              : toMessage("server.jobs.phase.found"),
            1,
            1,
          );

          if (mediaId === null) {
            if (
              !isBookRequest(request.kind) &&
              request.kind !== "bookSeries" &&
              request.kind !== "song"
            ) {
              log.warn(
                "requests",
                `${filed.title} was filed, but reading ${filed.folder} did not find it as the catalogue’s ${catalogueId}`,
              );
            }

            await matchArrivedRequests();

            return;
          }

          await sayARequestArrived({ ...request, title: filed.title }, mediaId);
          await matchArrivedRequests();
        });
      },
      [CHECK_EDITED_METADATA_JOB]: async (jobId) => {
        const asked = await titleMetadataService.noteCatalogueChanges((done, total) => {
          jobs.reportProgress(jobId, toMessage("server.main.askingTheCatalogue"), done, total);
        });

        jobs.reportProgress(
          jobId,
          toMessage("server.main.editedTitlesChecked", { count: asked }),
          asked,
          asked,
        );
      },
      [READ_ANIME_IDS_JOB]: async (jobId) => {
        const waiting = await animeIds.unchecked(
          new Date(Date.now() - ANIME_IDS_LOOKED_UP_AGAIN_MS),
          ANIME_IDS_AT_ONCE,
        );
        let done = 0;
        let lookedUp = 0;

        for (const one of waiting) {
          jobs.reportProgress(
            jobId,
            toMessage("server.main.askingTheCatalogue"),
            done,
            waiting.length,
          );

          const { value: described, trouble } = await troubleWatch.during(() =>
            describeForRequest(Number(one.tmdbId), "series", "auto", true),
          );

          if (trouble === null) {
            await animeIds.keep(
              one.id,
              {
                anilistId: described?.anime?.anilistId ?? null,
                malId: described?.anime?.malId ?? null,
              },
              new Date(),
            );
            lookedUp += 1;
          }

          done += 1;
        }

        jobs.reportProgress(
          jobId,
          toMessage("server.main.animeLookedUp", { count: lookedUp }),
          done,
          done,
        );
      },
      [READ_LIKENESS_JOB]: async (jobId) => {
        let read = 0;

        try {
          const outcome = await readWaitingLikeness({
            store: likenessStore,
            read: (title) =>
              troubleWatch.during(
                async () =>
                  (await catalogueProvider.readLikeness?.(title.catalogueId, title.kind)) ?? null,
              ),
            onProgress: (done, total) => {
              jobs.reportProgress(jobId, toMessage("server.main.askingTheCatalogue"), done, total);
            },
            isCancelled: () => jobs.isCancelled(jobId),
            now: () => new Date(),
          });

          read = outcome.read;

          if (outcome.trouble !== null) {
            log.warn(
              "catalogue",
              `similar titles: stopped after ${read.toString()}, ${outcome.trouble.reason}`,
            );
          }

          jobs.reportProgress(
            jobId,
            toMessage("server.main.titlesRead", { count: read }),
            read,
            read,
          );
        } finally {
          likenessService.forget();
        }

        if (read > 0) {
          realtime.publish("media", { event: "likeness" }, { kind: "everyone" });
        }
      },
      [READ_KEYFRAMES_AHEAD_JOB]: async (jobId) => {
        const { readKeyframesAhead: readAhead } = transcoder;

        if (readAhead === undefined) {
          return;
        }

        const outcome = await readKeyframesAhead({
          waiting: async () => {
            const rows = await db
              .select({ id: mediaItem.id, path: mediaItem.path })
              .from(mediaItem)
              .innerJoin(library, eq(library.id, mediaItem.libraryId))
              .leftJoin(
                mediaItemJob,
                and(
                  eq(mediaItemJob.mediaItemId, mediaItem.id),
                  eq(mediaItemJob.kind, READ_KEYFRAMES_AHEAD_JOB),
                ),
              )
              .where(
                and(
                  inArray(library.kind, ["movies", "shows", "anime"]),
                  isNull(mediaItemJob.mediaItemId),
                  isStillThere(),
                ),
              )
              .orderBy(desc(mediaItem.addedAt));
            const split = new Set(
              (
                await db
                  .select({ id: mediaPart.mediaItemId })
                  .from(mediaPart)
                  .groupBy(mediaPart.mediaItemId)
                  .having(sql`count(*) > 1`)
              ).map((row) => row.id),
            );

            return rows.filter((row) => !split.has(row.id) && readStreamedPath(row.path) === null);
          },
          readAhead: async (path, signal) => readAhead(path, jobId, signal),
          markRead: async (id) => markJobComplete(db, id, READ_KEYFRAMES_AHEAD_JOB),
          onUnreadable: (path) => {
            log.warn("scanner", `keyframes ahead: ${path} could not be read`);
          },
          onFailed: (path, failure) => {
            log.warn("scanner", `keyframes ahead: passed over ${path}: ${failure.message}`);
          },
          onProgress: (done, total) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), done, total);
          },
          isCancelled: () => jobs.isCancelled(jobId),
        });

        log.info(
          "scanner",
          `keyframes ahead: ${outcome.read.toString()} read, ${outcome.kept.toString()} already kept, ${outcome.skipped.toString()} skipped, ${outcome.unreadable.toString()} unreadable${outcome.isHeldBack ? ", the rest held back while somebody watches" : ""}`,
        );
      },
      [MEASURE_LOUDNESS_JOB]: async (jobId) => {
        const { measureLoudness } = transcoder;

        if (measureLoudness === undefined) {
          return;
        }

        const outcome = await measureWaitingLoudness({
          store: createDatabaseLoudnessStore(db),
          measure: measureLoudness,
          onProgress: (done, total) => {
            jobs.reportProgress(
              jobId,
              toMessage("server.main.doneOfTotalSongsMeasured", {
                done: done.toString(),
                total: total.toString(),
              }),
              done,
              total,
            );
          },
          isCancelled: () => jobs.isCancelled(jobId),
          now: () => new Date(),
        });

        log.info(
          "scanner",
          `music loudness: ${outcome.measured.toString()} songs measured, ${outcome.unheard.toString()} with nothing to hear, ${outcome.albums.toString()} albums levelled`,
        );
      },
      [REFRESH_REQUESTS_JOB]: async (jobId) => {
        if (requestsClient === null) {
          return;
        }

        await matchDepartedRequests();

        const followed = await requestsClient.followedRequests();

        if (followed.kind !== "answered") {
          log.warn(
            "requests",
            "refreshing requests: the requests service would not say what it follows",
          );

          return;
        }

        const libraries = await libraryService.list(asTheServer);
        let done = 0;

        for (const request of followed.value) {
          jobs.reportProgress(
            jobId,
            toMessage("server.main.askingTheCatalogue"),
            done,
            followed.value.length,
          );

          const into = libraries.find((entry) => entry.id === request.libraryId);
          const catalogue = await catalogueForRequest(
            {
              describeForRequest,
              describeMusicForRequest,
              describeSongForRequest: (asked) => describeSongForRequest(musicWebIdle, asked),
              describeBookForRequest: describeBook,
              describeAudiobookForRequest: describeAudiobook,
              describeBookSeriesForRequest: describeBookSeries,
            },
            { ...request, asAnime: into?.kind === "anime" },
          );

          if (catalogue !== null) {
            await requestsClient.updateRequestCatalogue(request.id, {
              catalogue,
              ...(into === undefined ? {} : { libraryPath: into.requestPath ?? into.path }),
              held:
                request.kind === "series" && request.tmdbId !== null && into !== undefined
                  ? heldInLibraryOf(
                      await arrivalLookup.seriesFiles(request.tmdbId.toString()),
                      into.id,
                      into.keepsShowsTogether,
                    )
                  : await heldMusicOf(arrivalLookup, request.kind, catalogue),
            });
          }

          done += 1;
        }

        jobs.reportProgress(
          jobId,
          toMessage("server.main.doneBroughtUpToDate", { done: done.toString() }),
          done,
          done,
        );
      },
      [READ_AGAIN_JOB]: async (jobId, payload) => {
        const parsed = ReadAgainJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a re-read job carried data Valence could not read.");

          return;
        }

        const { libraryId, paths, keepsMatches } = parsed.data;

        await runLibraryWork(READ_AGAIN_JOB, libraryId, payload, async () => {
          const read = await libraryService.runReadAgain(libraryId, paths, jobId, keepsMatches);

          if (read.mediaIds.length === 0) {
            return;
          }

          realtime.publish(
            "media",
            { event: "changed", mediaIds: read.mediaIds },
            { kind: "everyone" },
          );
          void tellLinkedOfChange({ libraryId }).catch(() => undefined);
          await followRematchedRequests(read.heldAs);
          await matchArrivedRequests();
        });
      },
      [REGENERATE_PREVIEWS_JOB]: async (jobId, payload) => {
        const parsed = RegeneratePreviewsJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error(
            "jobs",
            "job queue: a preview regeneration job carried data Valence could not read.",
          );

          return;
        }

        await runLibraryWork(REGENERATE_PREVIEWS_JOB, parsed.data.libraryId, payload, () =>
          libraryService.runRegeneratePreviews(
            parsed.data.libraryId,
            parsed.data.defaultAudioLanguage,
            jobId,
          ),
        );
      },
      [REGENERATE_TRICKPLAY_JOB]: async (jobId, payload) => {
        const parsed = RegenerateTrickplayJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a trickplay job carried data Valence could not read.");

          return;
        }

        await runLibraryWork(REGENERATE_TRICKPLAY_JOB, parsed.data.libraryId, payload, () =>
          libraryService.runRegenerateTrickplay(parsed.data.libraryId, jobId),
        );
      },
      [FETCH_LOGOS_JOB]: async (jobId, payload) => {
        const parsed = FetchLogosJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a logo job carried data Valence could not read.");

          return;
        }

        await runLibraryWork(FETCH_LOGOS_JOB, parsed.data.libraryId, payload, () =>
          libraryService.runFetchLogos(parsed.data.libraryId, jobId),
        );
      },
      [CLEAR_LIBRARY_PARTS_JOB]: async (jobId, payload) => {
        const parsed = ClearLibraryPartsJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a clearing job carried data Valence could not read.");

          return;
        }

        await runLibraryWork(CLEAR_LIBRARY_PARTS_JOB, parsed.data.libraryId, payload, () =>
          libraryService.runClearParts(parsed.data.libraryId, parsed.data.parts, jobId),
        );
      },
      [DETECT_SEGMENTS_JOB]: async (jobId, payload) => {
        const parsed = DetectSegmentsJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error(
            "jobs",
            "job queue: a segment detection job carried data Valence could not read.",
          );

          return;
        }

        await runLibraryWork(DETECT_SEGMENTS_JOB, parsed.data.libraryId, payload, () =>
          runDetectSegments(parsed.data.libraryId, jobId, parsed.data.isChaptersOnly === true),
        );
      },
      [NARROW_ARTWORK_JOB]: async (jobId) => {
        const { made, failed } = await narrowEveryPicture({
          listArtworkUrls,
          read: (url, width) => images.read(url, width),
          isCancelled: () => jobs.isCancelled(jobId),
          untilResumed: () => jobs.untilResumed(jobId),
          onProblem: (url) => {
            void jobHistory
              .recordIssue({
                jobRunId: jobId,
                path: url,
                reason: toMessage("error.image.thatArtworkCouldNotBeRead"),
              })
              .catch(() => {});
          },
          onProgress: (processed, total) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.artwork"), processed, total);
          },
        });

        log.info(
          "jobs",
          `card artwork: ${made.toString()} ready, ${failed.toString()} could not be made`,
        );
      },
      [REFRESH_CATALOGUE_PLAYLISTS_JOB]: async (jobId) => {
        const read = await musicServices.editors?.renew({
          isCancelled: () => jobs.isCancelled(jobId),
          onProgress: (done, total) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.playlists"), done, total);
          },
        });

        log.info(
          "music",
          read === undefined || read.playlists === 0
            ? "catalogue playlists: the catalogues showed no playlists"
            : `catalogue playlists: read ${read.playlists.toString()} playlists in ${read.shelves.toString()} rows, ${read.withLeads.toString()} with a main artist`,
        );
      },
      [REDRAW_CHART_COVERS_JOB]: async (jobId) => {
        await Promise.all([flagCovers.forget(), cityPictures.forget()]);
        await db
          .update(playlist)
          .set({ artworkPath: null })
          .where(
            inArray(
              playlist.id,
              db
                .select({ id: playlistImport.playlistId })
                .from(playlistImport)
                .where(
                  or(
                    sql`${playlistImport.source} like ${'%"kind":"apple"%'}`,
                    sql`${playlistImport.source} like ${'%"kind":"deezer"%'}`,
                  ),
                ),
            ),
          );
        log.info(
          "music",
          "chart covers: threw away every chart cover and the covers of followed catalogue playlists",
        );

        const read = await musicServices.editors?.renew({
          isCancelled: () => jobs.isCancelled(jobId),
          onProgress: (done, total) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.covers"), done, total);
          },
        });

        log.info(
          "music",
          `chart covers: drew the covers of ${(read?.playlists ?? 0).toString()} catalogue playlists again`,
        );
      },
      [REBUILD_MIXES_JOB]: () => {
        const forgotten = musicServices.mixes?.forgetEveryone() ?? 0;

        log.info(
          "music",
          `mixes: forgot ${forgotten.toString()} profiles' mixes, to be made again when next looked at`,
        );

        return Promise.resolve();
      },
      [FETCH_MUSIC_ARTWORK_JOB]: async () => {
        const shelves = await db
          .select({ id: library.id })
          .from(library)
          .where(eq(library.kind, "music"));

        for (const shelf of shelves) {
          await jobs.enqueue(SCAN_LIBRARY_JOB, { libraryId: shelf.id, force: true });
        }

        log.info(
          "music",
          `music artwork: queued a full scan of ${shelves.length.toString()} music libraries`,
        );
      },
      [CLEANUP_IMAGE_CACHE_JOB]: async (jobId) => {
        const removed = await cleanupImageCache({
          imageCacheDir: env.IMAGE_CACHE_DIR,
          profilesDir: env.PROFILE_IMAGE_DIR,
          files: {
            list: async (directory) => {
              const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);

              return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
            },
            remove: (path) => unlink(path),
          },
          nameFor: images.nameFor,
          listArtworkUrls,
          listKeptPictures: async () => {
            const faces = await db
              .select({ photoPath: viewerProfile.photoPath })
              .from(viewerProfile);

            const households = await db
              .select({ photoPath: userProfile.photoPath })
              .from(userProfile);

            const { splashscreenFile, brandLogoFile } = await settings.read();

            return [
              ...faces.map((row) => row.photoPath),
              ...households.map((row) => row.photoPath),
              splashscreenFile,
              brandLogoFile,
            ];
          },
          musicDir: musicArtworkDir,
          listMusicArtwork: async () => {
            const albums = await db.select({ path: musicAlbum.artworkPath }).from(musicAlbum);
            const artists = await db.select({ path: musicArtist.imagePath }).from(musicArtist);

            return [...albums, ...artists].map((row) => row.path);
          },
          onProblem: (path, reason) => {
            log.error("server", `image cache: ${path}: ${reason.message}`);
            void jobHistory.recordIssue({ jobRunId: jobId, path, reason }).catch(() => {});
          },
          onProgress: (phase, processed, total) => {
            jobs.reportProgress(jobId, toMessage(`server.jobs.phase.${phase}`), processed, total);
          },
        });

        const pagesRemoved = await sweepBookPages({
          directory: bookPagesDir,
          nowMs: Date.now(),
          files: {
            listChapters: async (directory) => {
              const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
              const folders = entries.filter((entry) => entry.isDirectory());
              const read = await Promise.all(
                folders.map(async (entry) => ({
                  name: entry.name,
                  lastReadMs:
                    (await stat(join(directory, entry.name)).catch(() => null))?.mtimeMs ??
                    Date.now(),
                })),
              );

              return read;
            },
            listPages: (directory) => readdir(directory).catch(() => []),
            removeChapter: (path) => rm(path, { recursive: true, force: true }),
            removePage: (path) => unlink(path),
            setLastRead: (path, atMs) => utimes(path, new Date(atMs), new Date(atMs)),
          },
          listChapterIds: async () =>
            (await db.select({ id: bookChapter.id }).from(bookChapter)).map((row) => row.id),
          onProblem: (path, reason) => {
            log.error("server", `book pages: ${path}: ${reason.message}`);
            void jobHistory.recordIssue({ jobRunId: jobId, path, reason }).catch(() => {});
          },
          onProgress: (processed, total) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.books"), processed, total);
          },
        });

        log.info(
          "server",
          `image cache cleanup: removed ${removed.toString()} file(s) and ${pagesRemoved.toString()} book chapter(s) or page(s)`,
        );
        void bookPageUsage.refresh();
      },
      [REENCODE_JOB]: async (jobId) => {
        const finished = await reencodeService.work(
          (processed, total) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.encoding"), processed, total);
          },
          () => jobs.isCancelled(jobId),
        );

        if (finished > 0) {
          void jobs.enqueue(PRE_TRANSCODE_JOB, {}, PRE_TRANSCODE_JOB);
        }
      },
      [FETCH_SUBTITLES_JOB]: async (jobId) => {
        const fetched = await subtitleSweep.run((done, total) => {
          jobs.reportProgress(
            jobId,
            toMessage("server.jobs.phase.checked", { count: done }),
            done,
            total,
          );
        });

        jobs.reportProgress(
          jobId,
          toMessage("server.jobs.phase.subtitlesFetched", { count: fetched }),
          1,
          1,
        );
      },
      [WRITE_SUBTITLES_JOB]: async (jobId) => {
        const started = await subtitleWritingSweep.run((done, total) => {
          jobs.reportProgress(
            jobId,
            toMessage("server.jobs.phase.checked", { count: done }),
            done,
            total,
          );
        });

        jobs.reportProgress(
          jobId,
          toMessage("server.jobs.phase.subtitlesBeingWritten", { count: started }),
          1,
          1,
        );
      },
      [FIND_ON_SCREEN_JOB]: async (jobId) => {
        const looked = await onScreenSweep.run({
          correlationId: jobId,
          isCancelled: () => jobs.isCancelled(jobId),
          onProgress: (done, total) => {
            jobs.reportProgress(
              jobId,
              toMessage("server.jobs.phase.checked", { count: done }),
              done,
              total,
            );
          },
        });

        jobs.reportProgress(
          jobId,
          toMessage("server.jobs.phase.titlesLookedThrough", { count: looked }),
          1,
          1,
        );
      },
      [FIND_CHAPTERS_JOB]: async (jobId) => {
        const { named, split } = await chapterFinder.run({
          isCancelled: () => jobs.isCancelled(jobId),
          untilResumed: () => jobs.untilResumed(jobId),
          onProgress: (done, total) => {
            jobs.reportProgress(
              jobId,
              toMessage("server.jobs.phase.checked", { count: done }),
              done,
              total,
            );
          },
        });

        log.info(
          "scanner",
          `chapters: titles found for ${named.toString()} audiobooks, ${split.toString()} films and episodes split at their scenes`,
        );
      },
      [PRE_TRANSCODE_JOB]: async (jobId) => {
        const ticked = await preTranscodingService.tick();

        jobs.reportProgress(jobId, toMessage(PRE_TRANSCODE_PHASES[ticked.kind]), 1, 1);
      },
      [CLEANUP_ARTEFACT_CACHE_JOB]: async () => {
        const swept = await sweepArtefactCache({
          quality: (await settings.read()).previewQuality,
          listLiveItems: async () => {
            const rows = await db
              .select({
                path: mediaItem.path,
                audioStreams: mediaItem.audioStreams,
                generation: library.generation,
                defaultAudioLanguage: library.defaultAudioLanguage,
                atSeconds: mediaPreviewOverride.atSeconds,
                clipSeconds: mediaPreviewOverride.durationSeconds,
              })
              .from(mediaItem)
              .innerJoin(library, eq(library.id, mediaItem.libraryId))
              .leftJoin(
                mediaPreviewOverride,
                and(
                  eq(mediaPreviewOverride.libraryId, mediaItem.libraryId),
                  eq(mediaPreviewOverride.path, mediaItem.path),
                ),
              );

            const turn = takeTurns();
            const live = [];

            for (const row of rows) {
              await turn();
              live.push({
                path: row.path,
                audioStreams: z.array(AudioStreamSchema).parse(row.audioStreams),
                generation: row.generation,
                defaultAudioLanguage: row.defaultAudioLanguage,
                previewMoment:
                  row.atSeconds === null
                    ? null
                    : { atSeconds: row.atSeconds, durationSeconds: row.clipSeconds },
              });
            }

            return live;
          },
          trickplay: {
            intervalSeconds: TRICKPLAY_INTERVAL_SECONDS,
            tileWidth: TRICKPLAY_TILE_WIDTH,
            columns: TRICKPLAY_COLUMNS,
            rows: TRICKPLAY_ROWS,
          },
          transcoder,
          onProblem: (what, reason) => {
            log.error("server", `artefact cache: ${what}: ${reason.message}`);

            const jobRunId = jobIdInScope();

            if (jobRunId !== null) {
              void jobHistory.recordIssue({ jobRunId, path: what, reason }).catch(() => {});
            }
          },
        });

        log.info(
          "server",
          `artefact cache cleanup: removed ${swept.removed.toString()} directory(ies), freed ${swept.freedBytes.toString()} byte(s), kept ${swept.kept.toString()}, skipped ${swept.tooNew.toString()} as too new`,
        );
      },
      [READ_CERTIFICATES_AGAIN_JOB]: async () => {
        const region = (await settings.read()).certificationRegion;
        const { looked, rated } = await readCertificatesAgain(db, region);

        log.info(
          "server",
          `certificates: read ${looked.toString()} again in ${region}, ${rated.toString()} of them certificated here`,
        );
      },
      [IMPORT_PLAN_JOB]: async (jobId, payload) => {
        const parsed = ImportJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: an import plan carried data Valence could not read.");

          return;
        }

        await importService.runPlanJob(jobId, parsed.data.runId);
      },
      [IMPORT_RUN_JOB]: async (jobId, payload) => {
        const parsed = ImportJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: an import carried data Valence could not read.");

          return;
        }

        await importService.runImportJob(jobId, parsed.data.runId);
      },
      [PRUNE_HISTORY_JOB]: async () => {
        const forgotten = await historyService.prune(
          new Date(Date.now() - HISTORY_KEPT_FOR_DAYS * 86_400_000),
        );

        log.info("server", `history: forgot ${forgotten.toString()} old viewings`);
      },
      [PREPARE_DOWNLOAD_JOB]: async (jobId, payload) => {
        const parsed = PrepareDownloadJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a download job carried data Valence could not read.");

          return;
        }

        await watchADownload({
          find: () => downloadService.find(parsed.data.downloadId),
          report: (percent, item) => {
            jobs.reportProgress(
              jobId,
              toMessage("server.jobs.phase.preparing"),
              percent,
              100,
              item,
            );
          },
          isCancelled: () => jobs.isCancelled(jobId),
        });
      },
      [CLEAR_OLD_DOWNLOADS_JOB]: async () => {
        const days = (await settings.read()).keepsDownloadsForDays;

        if (days === 0) {
          return;
        }

        const cleared = await downloadService.clearOutBefore(
          new Date(Date.now() - days * 86_400_000),
        );

        log.info("playback", `downloads: cleared out ${cleared.toString()} old download(s)`);
      },
      [CLEANUP_SESSIONS_JOB]: async (jobId) => {
        const removed = await cleanupSessions({
          deleteExpiredSessions: async () => {
            return countAffected(await db.delete(session).where(lt(session.expiresAt, new Date())));
          },
          deleteExpiredDeviceCodes: async () => {
            return countAffected(
              await db.delete(deviceCode).where(lt(deviceCode.expiresAt, new Date())),
            );
          },
          onProgress: (phase, processed, total) => {
            jobs.reportProgress(jobId, toMessage(`server.jobs.phase.${phase}`), processed, total);
          },
        });

        log.info("server", `session cleanup: removed ${removed.toString()} row(s)`);
      },
      [CHECK_CATALOGUE_CONNECTIVITY_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 0, 1);

        const reachable = await checkCatalogueConnectivity({
          readApiKey: async () => (await settings.read()).catalogueApiKey,
        });

        jobs.reportProgress(
          jobId,
          reachable
            ? toMessage("server.jobs.phase.reachable")
            : toMessage("server.jobs.phase.unreachable"),
          1,
          1,
        );
        log.info("catalogue", `catalogue connectivity: ${reachable ? "reachable" : "unreachable"}`);

        catalogueWatch.record(reachable);
      },
      [SYNC_LINKED_CATALOGUES_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 0, 1);

        const outcomes = await catalogueSync.syncAll();

        await tellOfLinkedArrivals();

        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 1, 1);
        log.info(
          "jobs",
          `linking: read ${outcomes.reduce((sum, one) => sum + one.kept, 0).toString()} shared titles from ${outcomes.length.toString()} linked servers`,
        );
      },
      [REFRESH_LIVE_TV_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 0, 1);

        const read = await liveTvService.refreshAll();

        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 1, 1);
        log.info("jobs", `live tv: read ${read.toString()} sources again`);
      },
      [CHECK_LIVE_CHANNELS_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 0, 1);

        const counts = await liveTvService.checkAll();

        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 1, 1);
        log.info(
          "jobs",
          `live tv: ${counts.onAir.toString()} channels on air, ${counts.offAir.toString()} off air, ${counts.refused.toString()} refused, ${(counts.gone + counts.unreachable + counts.notAStream).toString()} not working`,
        );
      },
      [CHECK_TRANSCODER_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 0, 1);

        const reachable = await transcoder.isReachable();

        jobs.reportProgress(
          jobId,
          reachable
            ? toMessage("server.jobs.phase.reachable")
            : toMessage("server.jobs.phase.unreachable"),
          1,
          1,
        );

        transcoderWatch.record(reachable);
      },
      [CHECK_REQUESTS_JOB]: async (jobId) => {
        if (requests === null) {
          return;
        }

        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checking"), 0, 1);

        const reachable = await requests.check();

        jobs.reportProgress(
          jobId,
          reachable
            ? toMessage("server.jobs.phase.reachable")
            : toMessage("server.jobs.phase.unreachable"),
          1,
          1,
        );
      },
      [TAKE_BACKUP_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 0, 1);

        const taken = await backupService.take("onSchedule");

        if (taken === "missing") {
          log.warn("server", `backups: ${SNAPSHOT_TOOL} is not installed, so no backup was taken`);

          return;
        }

        log.info("server", `backups: took ${taken.name}`);
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 1, 1);
      },
      [SEND_TELEMETRY_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 0, 1);

        await telemetry.send();

        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 1, 1);
      },
      [CHECK_DISK_SPACE_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 0, 1);

        const reading = MonitorDisksSchema.safeParse(await transcoder.readMonitor());

        if (!reading.success) {
          log.warn("server", "disk: the monitor did not say what the filesystems hold");

          return;
        }

        const { disks } = reading.data.resources;
        const paths = await pathsValenceWritesTo();
        const mounts = [...new Set(paths.flatMap((path) => findMountFor(path, disks) ?? []))];

        diskWatch.record(mounts, findDisksUnderPressure(paths, disks));

        jobs.reportProgress(
          jobId,
          toMessage("server.jobs.phase.checked", { count: mounts.length }),
          1,
          1,
        );
      },
      [CHECK_FOLLOWED_SERIES_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 0, 1);

        const told = await checkFollowedSeries({
          store: audiobookPreferences,
          series: async (seriesAsin) => audibleSeries(seriesAsin, musicWeb),
          tell: async (news) => {
            await events.publish({ event: "audiobooks.seriesNews", data: news });
          },
          onEach: (done, of) => {
            jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), done, of);
          },
        });

        jobs.reportProgress(jobId, toMessage("server.jobs.phase.checked", { count: told }), 1, 1);
      },
      [SEND_MEDIA_DIGEST_JOB]: async (jobId) => {
        jobs.reportProgress(jobId, toMessage("server.jobs.phase.reading"), 0, 1);

        const now = new Date();
        const { since, announce } = readDigestWindow(
          (await settings.read()).mediaDigestReadTo,
          now,
        );

        await settings.write({ mediaDigestReadTo: now.toISOString() });

        if (!announce) {
          log.info("server", "digest: first run, noting where to read from next time");

          return;
        }

        const arrived = await db
          .select({
            id: mediaItem.id,
            title: mediaItem.title,
            seriesId: mediaItem.seriesId,
            seriesTitle: mediaItem.seriesTitle,
            albumId: musicTrack.albumId,
            albumTitle: musicAlbum.title,
            seasonNumber: mediaItem.seasonNumber,
            episodeNumber: mediaItem.episodeNumber,
            releaseDate: mediaItem.releaseDate,
          })
          .from(mediaItem)
          .leftJoin(musicTrack, eq(musicTrack.mediaItemId, mediaItem.id))
          .leftJoin(musicAlbum, eq(musicAlbum.id, musicTrack.albumId))
          .where(
            and(
              gt(mediaItem.addedAt, since),
              lte(mediaItem.addedAt, now),
              isNull(mediaItem.extraKind),
              isNull(mediaItem.parentId),
              isStillThere(),
              notStreamed(db, "item"),
            ),
          );

        jobs.reportProgress(
          jobId,
          toMessage("server.jobs.phase.arrived", { count: arrived.length }),
          1,
          1,
        );

        if (arrived.length === 0) {
          return;
        }

        const requested = requestsClient === null ? null : await requestsClient.listRequests();
        const askedFor = new Map<string, Set<string>>();

        for (const request of requested?.kind === "answered" ? requested.value : []) {
          if (request.origin !== "monitored" && request.mediaId !== null) {
            for (const asker of askersOf(request)) {
              askedFor.set(asker.id, (askedFor.get(asker.id) ?? new Set()).add(request.mediaId));
            }
          }
        }

        const vapid = await readPushKeys();
        const limited: string[] = [];

        for (const { id } of await db.select({ id: user.id }).from(user)) {
          const isLimited =
            !(await storedPermissions.resolve(id)).has("administrator") &&
            ((await libraryService.refusedLibraries(id)).length > 0 ||
              (await libraryService.ceilingsFor(id)).length > 0);

          if (isLimited) {
            limited.push(id);
          }
        }

        const ownDigests = await Promise.all(
          limited.map(async (accountId) => {
            const viewer: Viewer = {
              kind: "account",
              accountId,
              profileId: null,
              isAdministrator: false,
            };
            const outOfReach = await Promise.all(
              arrived.map((item) => libraryService.isOutOfReach(viewer, item.id)),
            );

            return partsForOne(
              splitDigest(
                arrived.filter((_item, at) => outOfReach[at] !== true),
                askedFor,
              ),
              accountId,
            );
          }),
        );

        for (const part of [
          ...holdBackFrom(splitDigest(arrived, askedFor), limited),
          ...ownDigests.flat(),
        ]) {
          for (const notice of noticesOfNewMedia(part.items, now)) {
            await notifyHousehold({
              store: notifications,
              event: "media.added",
              title: notice.title,
              body: notice.body,
              link: notice.link,
              picture: notice.picture,
              vapid,
              phones,
              ...(part.only === undefined ? {} : { only: part.only }),
              ...(part.except === undefined ? {} : { except: part.except }),
              onProblem: (reason) => {
                log.error("server", `digest: ${reason}`);
              },
              announce: (userIds) => {
                realtime.publish(
                  "notifications",
                  { event: "media.added" },
                  { kind: "accounts", accountIds: [...userIds] },
                );
              },
            });
          }
        }

        realtime.publish("media", { added: arrived.length }, { kind: "everyone" });
      },
      [PRUNE_WEBHOOK_DELIVERIES_JOB]: async () => {
        const forgotten = await webhookSubscriptions.pruneDeliveries(
          new Date(Date.now() - WEBHOOK_DELIVERIES_KEPT_FOR_DAYS * 86_400_000),
        );

        log.info("server", `webhooks: forgot ${forgotten.toString()} old deliveries`);
      },
      [PRUNE_LOGS_JOB]: async () => {
        await log.flush();

        const forgotten = await logStore.forgetExpired(Date.now());

        log.info("server", `logs: forgot ${forgotten.toString()} old records`);
      },
      [PRUNE_JOB_HISTORY_JOB]: async () => {
        await jobHistory.forgetExpired(Date.now());

        log.info("server", "job history: forgot runs older than 30 days");
      },
      [PRUNE_AUDIT_JOB]: async () => {
        const forgotten = await auditService.prune(new Date());
        const forgottenFromLinks = await linkSharingStore.forgetActivityBefore(
          auditExpiry(new Date()).signIns,
        );

        log.info("server", `audit log: forgot ${forgotten.toString()} old entries`);
        log.info(
          "server",
          `linked servers: forgot ${forgottenFromLinks.toString()} old record entries`,
        );
      },
      [PRUNE_RESOURCE_HISTORY_JOB]: async () => {
        await resourceHistory.forgetExpired(Date.now());

        log.info("server", "resource history: forgot samples older than 7 days");
      },
      [RUN_PLUGIN_SCHEDULE_JOB]: async (_jobId, payload) => {
        const parsed = RunPluginScheduleJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a plugin schedule carried data Valence could not read.");

          return;
        }

        await running.plugins?.runSchedule(parsed.data.pluginId, parsed.data.scheduleId);
      },
      [RUN_PLUGIN_JOB]: async (jobId, payload, run) => {
        const parsed = RunPluginJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a plugin job carried data Valence could not read.");

          return;
        }

        await running.plugins?.runJob(jobId, parsed.data, run.attempt);
      },
      [DELIVER_WEBHOOK_JOB]: async (_jobId, payload) => {
        const parsed = DeliverWebhookJobSchema.safeParse(payload);

        if (!parsed.success) {
          log.error("jobs", "job queue: a delivery job carried data Valence could not read.");

          return;
        }

        const delivered = await runWebhookDelivery({
          subscriptions: webhookSubscriptions,
          subscriptionId: parsed.data.subscriptionId,
          payload: parsed.data.payload,
          brand: webhookBrandOf(
            env.BETTER_AUTH_URL,
            BrandSettingsSchema.catch(NO_BRAND).parse((await settings.read()).brand),
            await brandLogo.address(),
            SERVER_VERSION,
          ),
        });

        if (!delivered) {
          throw new Error(`The delivery to ${parsed.data.subscriptionId} did not land.`);
        }
      },
      [scheduleTriggerKind(SCAN_LIBRARY_JOB)]: scheduleAcrossLibraries((id) =>
        libraryService.scan(id, false),
      ),
      [scheduleTriggerKind(REGENERATE_PREVIEWS_JOB)]: scheduleAcrossLibraries((id) =>
        libraryService.regeneratePreviews(id),
      ),
      [scheduleTriggerKind(REGENERATE_TRICKPLAY_JOB)]: scheduleAcrossLibraries((id) =>
        libraryService.regenerateTrickplay(id),
      ),
      [scheduleTriggerKind(DETECT_SEGMENTS_JOB)]: scheduleAcrossLibraries(
        (id) => libraryService.detectSegments(id),
        ["shows", "anime"],
      ),
      [scheduleTriggerKind(RESET_LIBRARY_JOB)]: scheduleAcrossLibraries((id) =>
        libraryService.reset(id),
      ),
    },
    logScope,
  ),
  onProblem: (message) => {
    log.error("jobs", `job queue: ${message}`);
  },
  onStarted: async (entry) => {
    jobsStartedSinceLooked.add(nameOfJob(entry));
    jobEventLog.started(entry);
    realtime.publish("jobs", { event: "started", ...entry }, { kind: "everyone" });

    await jobHistory
      .recordStarted({ id: entry.jobId, kind: entry.kind, subject: entry.subject })
      .catch(() => {});
  },
  onProgress: (entry) => {
    jobEventLog.progress(entry);
    jobProgress.offer(entry.jobId, entry);
  },
  onFinished: (finished) => {
    jobProgress.forget(finished.jobId);
    jobEventLog.finished(finished);
    announceFinishedJob(finished);
    void jobHistory
      .recordFinished({
        id: finished.jobId,
        status: finished.reason !== null ? "failed" : finished.wasStopped ? "stopped" : "completed",
        errorMessage: finished.reason,
      })
      .catch(() => {});
  },
});

heldJobs.untilResumed = async () => {
  const jobId = jobs.currentJob();

  if (jobId !== null) {
    await jobs.untilResumed(jobId);
  }
};

const runLibraryWork = createLibraryWorkRunner({
  inProcess: libraryWork,
  acrossProcesses: librariesAcrossProcesses,
  jobs: {
    enqueueAfter: (kind, payload, seconds, singletonKey) =>
      jobs.enqueueAfter(kind, payload, seconds, singletonKey),
  },
  onDeferred: (kind, libraryId) => {
    log.info("jobs", `${kind}: another process has ${libraryId}, asking again shortly`);
  },
});

/**
 * Queues one webhook delivery to one subscriber. Queued rather than sent inline so a slow or
 * unreachable subscriber delays nothing, and so a failed delivery can be retried on its own.
 *
 * @param subscriptionId - Who is being delivered to.
 * @param payload - The event to deliver.
 */
const queueWebhookDelivery = async (subscriptionId: string, payload: string): Promise<void> => {
  await jobs.enqueue(DELIVER_WEBHOOK_JOB, { subscriptionId, payload });
};

openDeliveries = queueWebhookDelivery;

const maintenance = createDatabaseMaintenanceService({ jobs });
const readJobsTimezone = async (): Promise<string> =>
  resolveJobsTimezone({
    configured: (await settings.read()).jobsTimezone,
    environment: process.env["TZ"],
    host: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

const schedules = createJobScheduleService({
  store: createDatabaseJobTriggerStore(db),
  jobs,
  definitions: jobDefinitions,
  readTimezone: readJobsTimezone,
});

const catalogueProvider = createCatalogueMetadataProvider({
  readApiKey: async () => (await settings.read()).catalogueApiKey,
  readWantsTrailers: async () => (await settings.read()).fetchesCatalogueTrailers,
  onProblem: (reason) => {
    log.error("catalogue", `catalogue: ${reason}`);
  },
});

const arrivals = new Map<string, ScannedItem[]>();
const departures = new Map<string, ScannedItem[]>();

/**
 * Keeps what a scan changed until the scan ends, so that arrivals can be reported as a list as well
 * as one at a time. A library scans under a mutex, so one list per library is enough.
 *
 * @param held - Where to keep it.
 * @param libraryId - The library being scanned.
 * @param items - What changed.
 */
const remember = (held: Map<string, ScannedItem[]>, libraryId: string, items: ScannedItem[]) => {
  for (const item of items) {
    addToGroup(held, libraryId, item);
  }
};

const SCAN_GIVES_UP_AFTER_MILLISECONDS = 600_000;

const LONE_SCAN = t("server.main.aScanOnItsOwn");

const scanRuns = collectScanRuns({
  givesUpAfterMilliseconds: SCAN_GIVES_UP_AFTER_MILLISECONDS,
  onFinished: (report) => {
    void events.publish({ event: "library.scanned", data: report });
  },
});

const artworkUploads = join(dirname(env.PROFILE_IMAGE_DIR), "artwork");

const artworkNames = createArtworkNames(
  `${env.BETTER_AUTH_SECRET}:artwork-names`,
  join(env.IMAGE_CACHE_DIR, "names"),
);

/**
 * Where a picture is served by name, for anybody to fetch from the proxy or CDN in front, or from
 * Valence where nothing is.
 *
 * @param url - The picture.
 * @returns Its address, to which a width and `.webp` are added, or nothing for a picture that is
 *   not named.
 */
const artworkAddressOf = (url: string): string | null => {
  const name = artworkNames.nameOf(url);

  return name === null ? null : `${env.ARTWORK_URL}/api/artwork/${name}`;
};

/**
 * Lists every picture the libraries show: each file's poster, backdrop and logo, and every picture
 * chosen for a title in place of the catalogue's.
 *
 * @returns Their addresses, with nothing where a file has no such picture.
 */
const listArtworkUrls = async (): Promise<(string | null)[]> => {
  const items = await db
    .select({
      posterUrl: mediaItem.posterUrl,
      backdropUrl: mediaItem.backdropUrl,
      logoUrl: mediaItem.logoUrl,
    })
    .from(mediaItem);
  const chosen = await db.select({ url: mediaArtworkChoice.url }).from(mediaArtworkChoice);

  return [
    ...items.flatMap((item) => [item.posterUrl, item.backdropUrl, item.logoUrl]),
    ...chosen.map((row) => row.url),
  ];
};

const retryWhileChanging = createRetryWhileChanging({
  modifiedAtMs: (path) =>
    stat(path).then(
      (details) => (details.isFile() ? details.mtimeMs : null),
      () => null,
    ),
  libraries: () => db.select({ id: library.id, path: library.path }).from(library),
  readAgainLater: (libraryId, path, seconds, folder) =>
    jobs.enqueueAfter(READ_AGAIN_JOB, { libraryId, paths: [path] }, seconds, `settling:${folder}`),
});

const libraryService = createDatabaseLibraryService({
  db,
  artworkAddressOf,
  keptAnswers: diskAnswers,
  files: createMediaFileSystem(),
  transcoder,
  forgetKeptCopies: async (paths) => {
    for (const path of paths) {
      await transcoder.forgetRendition(path).catch(() => false);
    }
  },
  forcedAccel: async () => (await settings.read()).hardwareAccel,
  jobs,
  providers: [
    withRottenTomatoes(catalogueProvider, {
      readApiKey: async () => (await settings.read()).omdbKey,
      onProblem: (reason) => {
        log.error("catalogue", `ratings: ${reason}`);
      },
    }),
    createFilenameMetadataProvider(),
    createFanartProvider({ readApiKey: async () => (await settings.read()).fanartKey }),
  ],
  books: bookService,
  nameChapters: createChapterNamer(bookService, (series) =>
    findChapterNames(
      reportingTrouble((address) =>
        fetch(address, {
          headers: { "User-Agent": "Valence" },
          signal: AbortSignal.timeout(10_000),
        }),
      ),
      series,
    ),
  ),
  images: { forget: (url) => images.forget(url) },
  artworkUploads,
  music: {
    store: musicStore,
    artwork: musicArtwork,
    files: createMusicFileSystem(),
  },
  atOnce: env.MEDIA_JOBS,
  previewQuality: async () => (await settings.read()).previewQuality,
  usesKeyframeThumbnails: async () => (await settings.read()).usesKeyframeThumbnails,
  certificationRegion: async () => (await settings.read()).certificationRegion,
  onProblem: (path, reason) => {
    log.warn("scanner", `skipped ${path}: ${reason.message}`);

    const jobRunId = jobIdInScope();

    if (jobRunId !== null) {
      void jobHistory.recordIssue({ jobRunId, path, reason }).catch(() => {});
    }

    void retryWhileChanging(path).catch(() => false);
  },
  onArrived: (libraryId, item) => {
    remember(arrivals, libraryId, [item]);
    subtitleSweep.arrived(item.itemId);
    void foldStreamedFilms(db, [item.itemId]).catch((error: Error) => {
      log.warn("scanner", `could not fold a streamed film into the library: ${error.message}`);
    });
    void jobs.enqueue(FETCH_SUBTITLES_JOB, {}, FETCH_SUBTITLES_JOB);
  },
  onDeparted: (libraryId, items) => {
    remember(departures, libraryId, items);
  },
  onArtworkChanged: (mediaIds) => {
    realtime.publish("media", { event: "artwork", mediaIds }, { kind: "everyone" });
  },
  onDeleted: (libraryId, removed) => {
    void settleDeletion(libraryId, removed).catch((error) => {
      log.warn("scanner", `deleted files were not followed up: ${String(error)}`);
    });
  },
});

/**
 * Asks again when each programme next airs and what its airing season holds, in the background, so
 * neither the home page's Coming up nor the release calendar is kept waiting on the metadata
 * providers.
 */
const refreshWhatAirs = () => {
  void libraryService.refreshWhatAirs().catch((error: Error) => {
    log.warn("catalogue", `could not look up what airs next: ${error.message}`);
  });
};

setTimeout(refreshWhatAirs, REFRESHES_WHAT_AIRS_AFTER_MS).unref();
setInterval(refreshWhatAirs, REFRESHES_WHAT_AIRS_EVERY_MS).unref();

const collectionService = createDatabaseCollectionService({
  db,
  library: libraryService,
  artworkDirectory: collectionArtworkDir,
  onChanged: () => {
    realtime.publish("media", { event: "collections" }, { kind: "everyone" });
  },
});

/**
 * Tells anything subscribed what a scan brought in and took out, and every open page that the
 * library changed, handing back what arrived.
 *
 * @param libraryId - The library scanned.
 * @param scanned - Its name and kind.
 * @param result - What the scan changed.
 * @returns What arrived.
 */
const sayWhatAScanChanged = async (
  libraryId: string,
  scanned: { name: string; kind: LibraryKind },
  result: ScanResult,
): Promise<ScannedItem[]> => {
  const changed =
    result.added + result.updated + result.removed + (result.missing ?? 0) + (result.returned ?? 0);

  if (changed > 0) {
    void tellLinkedOfChange({ libraryId }).catch(() => undefined);
    void jobs.enqueue(READ_LIKENESS_JOB, {}, READ_LIKENESS_JOB);

    if (scanned.kind !== "music") {
      void jobs.enqueue(FIND_CHAPTERS_JOB, {}, FIND_CHAPTERS_JOB);
    }

    if (scanned.kind === "music") {
      void jobs.enqueue(MEASURE_LOUDNESS_JOB, {}, MEASURE_LOUDNESS_JOB);
    }

    if (scanned.kind === "movies" || scanned.kind === "shows" || scanned.kind === "anime") {
      void jobs.enqueue(READ_KEYFRAMES_AHEAD_JOB, {}, READ_KEYFRAMES_AHEAD_JOB);
    }
  }

  const arrived = arrivals.get(libraryId) ?? [];
  const departed = departures.get(libraryId) ?? [];

  arrivals.delete(libraryId);
  departures.delete(libraryId);

  const named = (item: ScannedItem) => ({
    ...item,
    kind: mediaKindOf(item, scanned.kind),
    libraryId,
    libraryName: scanned.name,
  });

  for (const item of arrived) {
    await events.publish({ event: "media.added", data: named(item) });
  }

  for (const item of departed) {
    await events.publish({ event: "media.removed", data: named(item) });
  }

  if (changed > 0) {
    realtime.publish("media", { added: result.added }, { kind: "everyone" });
  }

  return arrived;
};

/**
 * Follows up files deleted from the library by hand as a scan finding them gone would: whoever
 * listens hears they left, every open page reads the library again, and the requests they answered
 * are let go of, so the catalogue stops saying they are here.
 *
 * @param libraryId - The library they were deleted from.
 * @param removed - How many items went.
 */
const settleDeletion = async (libraryId: string, removed: number): Promise<void> => {
  const scanned = (await libraryService.list(asTheServer)).find((entry) => entry.id === libraryId);

  await sayWhatAScanChanged(
    libraryId,
    { name: scanned?.name ?? t("common.aLibrary"), kind: scanned?.kind ?? "movies" },
    { added: 0, updated: 0, removed, failed: 0 },
  );
  await matchDepartedRequests();
};

const animeIds = createDatabaseAnimeIds(db);

const likenessStore = createDatabaseLikenessStore(db);

const likenessService = createLikenessService({ db, store: likenessStore, artworkAddressOf });

const ANIME_IDS_LOOKED_UP_AGAIN_MS = 30 * 24 * 60 * 60 * 1000;

const ANIME_IDS_AT_ONCE = 100;

const describeAnime = createAnimeDescriber({
  web: musicWeb,
  readEpisodeGroups: (tmdbId) =>
    catalogueProvider.readEpisodeGroups?.(tmdbId) ?? Promise.resolve([]),
  searchFilms: (query) => catalogueProvider.search?.(query, "movie") ?? Promise.resolve([]),
});

/**
 * What the catalogue says about a film or series somebody is asking for, and of anime its cours,
 * names and ids besides.
 *
 * @param tmdbId - Its catalogue id.
 * @param kind - Whether it is a film or a series.
 * @param courOrder - How the operator asked for an anime's cours to be worked out.
 * @param asAnime - Whether to treat it as anime whatever the catalogue says, as for a series filed
 *   into an anime library.
 * @returns What a request needs to know, or null where the catalogue would not say.
 */
const describeForRequest = async (
  tmdbId: number,
  kind: VideoRequestKind,
  courOrder?: CourOrder,
  asAnime = false,
): Promise<RequestCatalogue | null> => {
  const described =
    (await catalogueProvider.describeForRequest?.(
      tmdbId.toString(),
      kind === "film" ? "movie" : "tv",
    )) ?? null;

  return described === null || (described.isAnime !== true && !asAnime) || kind !== "series"
    ? described
    : { ...described, anime: await describeAnime(tmdbId, described, courOrder) };
};

/**
 * What MusicBrainz knows of an artist or an album asked for.
 *
 * @param musicBrainzId - The artist, or the album's release group.
 * @param kind - Whether it is an artist or an album.
 * @returns What a request keeps of it, or null where MusicBrainz does not know it.
 */
const describeMusicForRequest = (
  musicBrainzId: string,
  kind: MusicCatalogueKind,
  mostPages?: number,
  web: MusicWeb = musicWebNow,
): Promise<RequestCatalogue | null> =>
  kind === "artist"
    ? describeArtistForRequest(web, musicBrainzId, mostPages, mostPages === undefined)
    : describeAlbumForRequest(web, musicBrainzId, true);

const WARMED_ARTISTS = 20;

const warmed = new Set<string>();

/**
 * Finds the artists at the top of a chart in MusicBrainz and reads what they have put out, one after
 * another in the background and behind anything somebody is waiting on, so that opening one from the
 * chart is answered from what is kept rather than after several slow calls to MusicBrainz.
 *
 * @param artists - The charted artists, most played first.
 */
const warmUpChartedArtists = async (artists: readonly { id: string }[]): Promise<void> => {
  for (const artist of artists) {
    const appleId = artist.id.slice(APPLE_ID_PREFIX.length);
    const key = `apple:artist:${appleId}`;
    const find = () => findAppleOnMusicBrainz(musicWebIdle, "artist", appleId);
    const isFound = await foundOnMusicBrainz.warm(key, find).catch(() => false);
    const musicBrainzId = isFound
      ? await foundOnMusicBrainz.keep(key, find).catch(() => null)
      : null;

    if (musicBrainzId !== null) {
      await described
        .warm(`artist:${musicBrainzId}`, () =>
          describeMusicForRequest(musicBrainzId, "artist", ALBUM_PAGES_SHOWN, musicWebIdle),
        )
        .catch(() => false);
    }
  }
};

const requestedAlbums = createDatabaseRequestedAlbumStore(db);

const DESCRIPTIONS_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

const IDS_KEPT_MS = 30 * 24 * 60 * 60 * 1000;

const ANSWERS_SWEPT_EVERY_MS = 24 * 60 * 60 * 1000;

/**
 * Removes every answer kept on disk for longer than the longest any answer lives, so answers
 * nobody asks for again do not pile up.
 */
const sweepKeptAnswers = () => {
  void diskAnswers.sweep(IDS_KEPT_MS).then((swept) => {
    if (swept > 0) {
      log.info("catalogue", `removed ${swept.toString()} answers kept on disk past their time`);
    }
  });
};

sweepKeptAnswers();
setInterval(sweepKeptAnswers, ANSWERS_SWEPT_EVERY_MS).unref();

const CHARTS_LIVE_FOR_MS = 6 * 60 * 60 * 1000;

const PLAYLIST_SONGS_READ = 50;

const RELEASES_LIVE_FOR_MS = 12 * 60 * 60 * 1000;

const DEEZER_RELATED = 10;

const EDITORS_PLAYLISTS = 20;

const DEEZER_TOP_SONGS = 50;

const ARTISTS_READ = 500;

const RELEASING_ARTISTS = 12;

const charted = createAnswerKeeper<MusicCharts>(CHARTS_LIVE_FOR_MS, {
  stored: { answers: diskAnswers, schema: MusicChartsSchema, livesForMs: CHARTS_LIVE_FOR_MS },
});

const shelved = createAnswerKeeper<OpenLibraryShelf[]>(CHARTS_LIVE_FOR_MS);

const mangaTitles = createMangaTitles(musicWeb);

/**
 * What Open Library says of a book, for a request, with a manga volume it only knows in Japanese,
 * Chinese or Korean named in English, and its other names kept to search by.
 *
 * @param openLibraryId - The number the work goes by.
 * @returns What it says, or null where Open Library does not know the work.
 */
const describeBook = async (openLibraryId: number) => {
  const described = await describeBookForRequest(musicWeb, openLibraryId);
  const manga = described === null ? null : await mangaTitles.of(described.title);

  return described === null || manga === null
    ? described
    : {
        ...described,
        title: manga.title,
        aliases: [...new Set([...described.aliases, ...manga.aliases])],
      };
};

const SERIES_KEPT_FOR_MS = 24 * 60 * 60 * 1000;

const seriesDescribed = createAnswerKeeper<RequestCatalogue | null>(SERIES_KEPT_FOR_MS, {
  holds: 500,
});

/**
 * What Audible says of a book series, each book found on Open Library, kept a day since finding
 * every book takes a while.
 *
 * @param seriesAsin - The series' Audible id.
 * @returns What a request keeps of it, or null where Audible does not know it.
 */
const describeBookSeries = (seriesAsin: string): Promise<RequestCatalogue | null> =>
  seriesDescribed.keep(seriesAsin, () => describeBookSeriesForRequest(musicWeb, seriesAsin));

const audiobooksRead = createAnswerKeeper<AudiobookFound | null>(SERIES_KEPT_FOR_MS, {
  holds: 500,
});

/**
 * One recording Audible sells, from this server's store, by its Audible id, kept a day.
 *
 * @param asin - Its Audible id.
 * @returns The recording, or null where Audible does not know it.
 */
const readAudiobook = (asin: string): Promise<AudiobookFound | null> =>
  audiobooksRead.keep(asin, async () => {
    const [found] = await readAudibleMatches(musicWeb, await audibleMarket(), { asin });

    return found ?? null;
  });

/**
 * What Audible says of a book asked for by its Audible id, for a request.
 *
 * @param asin - Its Audible id.
 * @returns What a request keeps of it, or null where Audible does not know it.
 */
const describeAudiobook = async (asin: string): Promise<RequestCatalogue | null> => {
  const found = await readAudiobook(asin);

  return found === null ? null : requestCatalogueOfAudiobook(found);
};

const studioed = createAnswerKeeper<CatalogueStudio[]>(CHARTS_LIVE_FOR_MS);

const ALBUM_PAGES_SHOWN = 1;

const described = createAnswerKeeper<RequestCatalogue | null>(CHARTS_LIVE_FOR_MS, {
  stored: {
    answers: diskAnswers,
    schema: RequestCatalogueSchema.nullable(),
    livesForMs: DESCRIPTIONS_KEPT_MS,
  },
});

const logoed = createAnswerKeeper<string | null>(CHARTS_LIVE_FOR_MS);

const foundOnMusicBrainz = createAnswerKeeper<string | null>(CHARTS_LIVE_FOR_MS, {
  stored: { answers: diskAnswers, schema: z.string().nullable(), livesForMs: IDS_KEPT_MS },
});

const COVERS_READ_AT_ONCE = 10;

/**
 * Everything an artist in the library has put out, and which of it the library holds: the artist's
 * MusicBrainz id from their tags, or else found by their name, and their release groups read as the
 * request page reads them, so the two share what is kept. Their covers start being found at once,
 * a few at a time in the order they are shown, so they are there, or on their way, by the time the
 * page asks for them.
 *
 * @param viewer - Who is asking, which decides the albums they can see.
 * @param artistId - The artist, as the library knows them.
 * @returns The discography, or nothing where the artist is not found on MusicBrainz.
 */
const readDiscography = async (
  viewer: Viewer,
  artistId: string,
): Promise<ArtistDiscography | null> => {
  const links = await musicLibrary.readArtistLinks(viewer, artistId);

  if (links === null) {
    return null;
  }

  const musicBrainzId =
    links.musicBrainzId ??
    (await foundOnMusicBrainz
      .keep(`named:artist:${links.name}`, () =>
        findNamedOnMusicBrainz(musicWebNow, "artist", links.name, null),
      )
      .catch(() => null));

  if (musicBrainzId === null) {
    return null;
  }

  const catalogue = await described
    .keep(`artist:${musicBrainzId}`, () =>
      describeMusicForRequest(musicBrainzId, "artist", ALBUM_PAGES_SHOWN),
    )
    .catch(() => null);

  if (catalogue === null) {
    return null;
  }

  const releases = discographyOf(catalogue.albums, links);

  void readAheadAtOnce(releases, COVERS_READ_AT_ONCE, (release) =>
    cataloguePictures.cover(release.id, {
      title: release.title,
      artist: links.name,
      type: release.type,
    }),
  );

  return { musicBrainzId, releases };
};

musicServices.discography = readDiscography;

void hasMusicLibrary(db)
  .then(async (hasMusic) => {
    if (hasMusic) {
      await musicServices.editors?.warm();
    }
  })
  .catch((error: Error) => {
    log.warn("music", `catalogue playlists: could not be read ahead: ${error.message}`);
  });

musicServices.preferences = createDatabaseMusicPreferences(
  db,
  async () => (await settings.read()).certificationRegion,
);

const appleAlbums = createAnswerKeeper<AppleAlbumDetail | null>(CHARTS_LIVE_FOR_MS, {
  stored: {
    answers: answersUnder("apple-album-notes", diskAnswers),
    schema: AppleAlbumDetailSchema.nullable(),
    livesForMs: DESCRIPTIONS_KEPT_MS,
  },
});

const deezerAlbums = createAnswerKeeper<DeezerAlbumDetail | null>(CHARTS_LIVE_FOR_MS);

const albumFactsKept = createAnswerKeeper<AlbumFacts | null>(CHARTS_LIVE_FOR_MS, {
  stored: {
    answers: answersUnder("album-facts", diskAnswers),
    schema: AlbumFactsSchema.nullable(),
    livesForMs: DESCRIPTIONS_KEPT_MS,
  },
});

const booksAbout = createAnswerKeeper<OpenLibraryAbout | null>(CHARTS_LIVE_FOR_MS);

const bookDetailsKept = createAnswerKeeper<BookAboutFound | null>(CHARTS_LIVE_FOR_MS);

const readBookDetails = createBookDetails({
  audible: async (ask) =>
    readAudibleAbout(musicWeb, audibleMarketOf((await settings.read()).certificationRegion), ask),
  hardcover: async (ask) => {
    const { hardcoverKey } = await settings.read();

    return hardcoverKey === "" ? null : readHardcoverAbout(hardcoverFetch, hardcoverKey, ask);
  },
  openLibrary: async (ask) => {
    const about = await booksAbout.keep(`${ask.author ?? ""}\n${ask.title}`, () =>
      readOpenLibraryAbout(askedWeb, ask.title, ask.author),
    );

    return about === null
      ? null
      : {
          ...about,
          byAuthor: about.byAuthor.map(bookAsTitle),
          alike: about.alike.map(bookAsTitle),
        };
  },
});

const bookSeriesFound = createAnswerKeeper<{
  asin: string;
  name: string;
  position: string | null;
} | null>(CHARTS_LIVE_FOR_MS);

const released = createAnswerKeeper<FoundRelease[]>(RELEASES_LIVE_FOR_MS);

/**
 * The reads an album's page is made of, each with the keeper it is kept in and the key it is kept
 * under, made through a given way out to the web, so a page and reading ahead fill the same answers.
 *
 * @param web - The way out to the web to read through.
 * @returns The reads.
 */
const albumPageReads = (web: MusicWeb) => ({
  description: (musicBrainzId: string, kind: MusicCatalogueKind) =>
    [
      described,
      `${kind}:${musicBrainzId}`,
      () => describeMusicForRequest(musicBrainzId, kind, ALBUM_PAGES_SHOWN, web),
    ] as const,
  facts: (musicBrainzId: string) =>
    [albumFactsKept, musicBrainzId, () => readAlbumFacts(web, musicBrainzId)] as const,
  apple: (album: {
    title: string;
    artistName: string;
    releaseGroupId: string;
    type: ReleaseType | null;
  }) =>
    [
      appleAlbums,
      album.releaseGroupId,
      async () =>
        describeAppleAlbum(web, {
          ...album,
          barcodes: await readAlbumBarcodes(web, album.releaseGroupId),
        }),
    ] as const,
  deezer: (album: { title: string; artistName: string; releaseGroupId: string }) =>
    [
      deezerAlbums,
      album.releaseGroupId,
      async () =>
        describeDeezerAlbum(web, {
          ...album,
          barcodes: () => readAlbumBarcodes(web, album.releaseGroupId),
        }),
    ] as const,
  appleOnMusicBrainz: (kind: MusicCatalogueKind, appleId: string) =>
    [
      foundOnMusicBrainz,
      `apple:${kind}:${appleId}`,
      () => findAppleOnMusicBrainz(web, kind, appleId, appleTold.albumOf(appleId)),
    ] as const,
});

/**
 * Reads an answer through its keeper, from what is kept where it can be.
 *
 * @param read - The keeper, the key and how to read the answer.
 * @returns The answer.
 */
const keptRead = <Answer>([keeper, key, read]: readonly [
  AnswerKeeper<Answer>,
  string,
  () => Promise<Answer>,
]): Promise<Answer> => keeper.keep(key, read);

const readsNow = albumPageReads(musicWebNow);

const APPLE_ALBUM_WAITED_FOR_MS = 250;

const DEEZER_ALBUM_WAITED_FOR_MS = 1000;

const TAUGHT_COVER_EDGE = 1200;

const discovery: Discovery = {
  musicReleases: () =>
    released.keep("releases", async () => {
      const artists = (await musicLibrary.listArtists(asTheServer, { limit: ARTISTS_READ }))
        .toSorted((one, other) => other.trackCount - one.trackCount)
        .map((artist) => artist.name);
      const today = new Date().toISOString().slice(0, 10);
      const fresh = await readFreshReleases(musicWeb);

      return fresh === null
        ? findMusicReleases(
            musicWeb,
            artists.slice(0, RELEASING_ARTISTS).map((name) => ({ name, musicBrainzId: null })),
            (name) =>
              foundOnMusicBrainz.keep(`artist-name:${name}`, () =>
                findArtistOnMusicBrainz(musicWeb, name),
              ),
            today,
          )
        : matchFreshReleases(fresh, artists, today);
    }),
  browse: (browsing) =>
    catalogueProvider.browse?.(browsing) ?? Promise.resolve({ matches: [], hasMore: false }),
  search: (searching) =>
    catalogueProvider.searchPages?.(searching) ?? Promise.resolve({ matches: [], hasMore: false }),
  genres: (kind) => catalogueProvider.genres?.(kind) ?? Promise.resolve([]),
  personWork: (personId) =>
    catalogueProvider.readPersonWork?.(personId) ?? Promise.resolve({ titles: [], timeline: [] }),
  similarTitles: (externalId, kind) =>
    catalogueProvider.readSimilarTitles?.(externalId, kind) ?? Promise.resolve([]),
  studios: () =>
    studioed.keep("studios", () => catalogueProvider.studios?.() ?? Promise.resolve([])),
  charts: async (genre = 0, asked) => {
    const country = (asked ?? (await settings.read()).certificationRegion).toLowerCase();
    const key = `charts:${country}:${genre.toString()}`;
    const charts = await charted.keep(key, () => readAppleCharts(musicWeb, country, genre));

    for (const album of charts.albums) {
      appleTold.learnAlbum(album.id.slice(APPLE_ID_PREFIX.length), album);

      if (album.coverUrl !== null) {
        const cover = appleArtworkAt(album.coverUrl, TAUGHT_COVER_EDGE);

        for (const type of [null, "album"] as const) {
          void cataloguePictures
            .learnNamedCover({ title: album.title, artist: album.artist, type }, cover)
            .catch(() => undefined);
        }
      }
    }

    for (const artist of charts.artists) {
      const appleArtistId =
        artist.pictureUrl === null
          ? null
          : new URL(artist.pictureUrl, "http://charts.invalid").searchParams.get("apple");

      if (appleArtistId !== null) {
        appleTold.learnArtist(artist.name, appleArtistId);
      }
    }

    if (!warmed.has(key)) {
      warmed.add(key);
      void warmUpChartedArtists(charts.artists.slice(0, WARMED_ARTISTS));
    }

    return charts;
  },
  describeTitle: (tmdbId, kind) =>
    catalogueProvider.describeTitle?.(tmdbId, kind) ?? Promise.resolve(null),
  readLogo: (tmdbId, kind) =>
    logoed.keep(`${kind}:${tmdbId}`, () =>
      catalogueProvider.readLogoUrl === undefined
        ? Promise.resolve(null)
        : catalogueProvider.readLogoUrl({ externalId: tmdbId, isSeries: kind === "tv" }),
    ),
  describeMusic: (musicBrainzId, kind) => keptRead(readsNow.description(musicBrainzId, kind)),
  bookShelves: () => shelved.keep("books", () => readOpenLibraryShelves(musicWeb)),
  searchBooks: async (query) => mangaTitles.retitled(await searchOpenLibrary(askedWeb, query)),
  searchAudiobooks: async (query) => {
    const market = await audibleMarket();

    return (await readAudibleMatches(askedWeb, market, { keywords: query })).filter(
      (found) => found.language === null || found.language.toLowerCase() === market.language,
    );
  },
  describeAudiobook: readAudiobook,
  aboutBook: (title, author) =>
    booksAbout.keep(`${author ?? ""}\n${title}`, () =>
      readOpenLibraryAbout(askedWeb, title, author),
    ),
  describeBook: (openLibraryId) => describeOpenLibraryBook(musicWeb, openLibraryId),
  resolveBook: createBookIdResolver({
    nameOnAudible: async (asin) => {
      const market = audibleMarketOf((await settings.read()).certificationRegion);
      const [found] = await readAudibleMatches(musicWeb, market, { asin });

      return found === undefined ? null : { title: found.title, author: found.authors[0] ?? null };
    },
    nameOnHardcover: async (id) => {
      const { hardcoverKey } = await settings.read();

      return hardcoverKey === "" ? null : readHardcoverName(hardcoverFetch, hardcoverKey, id);
    },
    searchOpenLibrary: (query) => searchOpenLibrary(askedWeb, query),
  }),
  findBookSeries: (title, author) =>
    bookSeriesFound.keep(`${author ?? ""}\n${title}`, async () => {
      const inSeries = (await readNarrations(musicWeb, title, author)).find(
        (narration) => (narration.seriesAsin ?? null) !== null && narration.series !== null,
      );

      return inSeries?.seriesAsin === undefined ||
        inSeries.seriesAsin === null ||
        inSeries.series === null
        ? null
        : {
            asin: inSeries.seriesAsin,
            name: inSeries.series,
            position: inSeries.seriesPosition ?? null,
          };
    }),
  readAlbumFacts: (musicBrainzId) => keptRead(readsNow.facts(musicBrainzId)),
  describeAppleAlbum: (album) =>
    answerInTime<AppleAlbumDetail | null | undefined>(
      keptRead(readsNow.apple(album)),
      undefined,
      APPLE_ALBUM_WAITED_FOR_MS,
    ),
  describeDeezerAlbum: (album) =>
    answerInTime<DeezerAlbumDetail | null | undefined>(
      keptRead(readsNow.deezer(album)),
      undefined,
      DEEZER_ALBUM_WAITED_FOR_MS,
    ),
  findAppleOnMusicBrainz: (kind, appleId) => keptRead(readsNow.appleOnMusicBrainz(kind, appleId)),
  findOnMusicBrainz: (kind, deezerId) =>
    foundOnMusicBrainz.keep(`${kind}:${deezerId.toString()}`, () =>
      findOnMusicBrainz(musicWebNow, kind, deezerId),
    ),
  lookup: createDatabaseCatalogueLookup(db),
};

const musicWebIdle = musicWeb.idle ?? musicWeb;

const readsAhead = albumPageReads(musicWebIdle);

/**
 * Reads an answer ahead through its keeper, when nothing else is waiting, unless it is kept already.
 *
 * @param read - The keeper, the key and how to read the answer.
 * @returns Whether it is kept now.
 */
const warmedRead = <Answer>([keeper, key, read]: readonly [
  AnswerKeeper<Answer>,
  string,
  () => Promise<Answer>,
]): Promise<boolean> => keeper.warm(key, read);

/**
 * Reads ahead everything an album's page shows, through the same reads the page makes, when nothing
 * else is waiting on the sites they ask.
 *
 * @param id - The album, by its MusicBrainz release group or the Apple id a chart lists it under.
 * @returns Whether it could be read; true too where there is nothing to read.
 */
const warmAlbumPage = async (id: string): Promise<boolean> => {
  const appleId = id.startsWith(APPLE_ID_PREFIX) ? id.slice(APPLE_ID_PREFIX.length) : null;

  if (appleId !== null && !(await warmedRead(readsAhead.appleOnMusicBrainz("album", appleId)))) {
    return false;
  }

  const musicBrainzId =
    appleId === null ? id : await keptRead(readsAhead.appleOnMusicBrainz("album", appleId));

  if (musicBrainzId === null) {
    return true;
  }

  const [isDescribed, isTold] = await Promise.all([
    warmedRead(readsAhead.description(musicBrainzId, "album")),
    warmedRead(readsAhead.facts(musicBrainzId)),
  ]);

  if (!isDescribed || !isTold) {
    return false;
  }

  const found = await keptRead(readsAhead.description(musicBrainzId, "album"));

  if (found === null || found.artist === null) {
    return true;
  }

  const album = { title: found.title, artistName: found.artist, releaseGroupId: musicBrainzId };
  const warmed = await Promise.all([
    warmedRead(readsAhead.deezer(album)),
    warmedRead(readsAhead.apple({ ...album, type: found.albums[0]?.type ?? null })),
  ]);

  return warmed.every(Boolean);
};

const WARMS_FIRST_AFTER_MS = 2 * 60 * 1000;

const WARMS_EVERY_MS = 6 * 60 * 60 * 1000;

const WARMS_AGAIN_AFTER_A_REFUSAL_MS = 30 * 60 * 1000;

const warmShownAlbums = createAlbumWarmer({
  shown: async () => {
    if (
      requestsClient === null ||
      !requestableKindsOf(await libraryService.list(asTheServer)).includes("album")
    ) {
      return [];
    }

    const [releases, charts] = await Promise.all([
      discovery.musicReleases().catch(() => []),
      discovery.charts().catch(() => null),
    ]);

    return [
      ...releases.filter((release) => release.isOut).map((release) => release.title.id),
      ...(charts?.albums ?? []).map((album) => album.id),
    ];
  },
  warm: warmAlbumPage,
});

/**
 * Reads ahead the albums the audio home shows, and tries again in a while where a site turned it
 * away.
 */
const warmTheAudioHome = () => {
  void warmShownAlbums()
    .then((outcome) => {
      if (outcome === "stopped") {
        setTimeout(warmTheAudioHome, WARMS_AGAIN_AFTER_A_REFUSAL_MS).unref();
      }
    })
    .catch((error: Error) => {
      log.warn("catalogue", `could not read ahead the albums on the audio home: ${error.message}`);
    });
};

setTimeout(warmTheAudioHome, WARMS_FIRST_AFTER_MS).unref();
setInterval(warmTheAudioHome, WARMS_EVERY_MS).unref();

const artistBios = createAnswerKeeper<{ bio: string; sourceUrl: string | null } | null>(
  CHARTS_LIVE_FOR_MS,
  {
    stored: {
      answers: answersUnder("artist-bio", diskAnswers),
      schema: z.object({ bio: z.string(), sourceUrl: z.string().nullable() }).nullable(),
      livesForMs: DESCRIPTIONS_KEPT_MS,
    },
  },
);

const ARTISTS_WARMED = 500;

/**
 * Reads ahead what a library artist's page shows from MusicBrainz and Wikipedia — who they are
 * there, everything they have put out, and the sentences about them — through the same keepers
 * the page reads, when nothing else is waiting on those sites. Their covers are left for the page,
 * since each costs a turn of Apple's.
 *
 * @param artistId - The artist, by their id in the library.
 * @returns Whether it could be read; true too where there is nothing to read.
 */
const warmArtistPage = async (artistId: string): Promise<boolean> => {
  const links = await musicLibrary.readArtistLinks(asTheServer, artistId);

  if (links === null) {
    return true;
  }

  const idOf = async (key: string, find: () => Promise<string | null>) =>
    links.musicBrainzId ??
    ((await foundOnMusicBrainz.warm(key, find)) ? foundOnMusicBrainz.keep(key, find) : undefined);
  const shown = await idOf(`named:artist:${links.name}`, async () =>
    findNamedOnMusicBrainz(musicWebIdle, "artist", links.name, null),
  );
  const told = await idOf(`artist-name:${links.name}`, async () =>
    findArtistOnMusicBrainz(musicWebIdle, links.name),
  );

  if (shown === undefined || told === undefined) {
    return false;
  }

  const read = await Promise.all([
    ...[...new Set([shown, told])].flatMap((musicBrainzId) =>
      musicBrainzId === null
        ? []
        : [
            described.warm(`artist:${musicBrainzId}`, () =>
              describeMusicForRequest(musicBrainzId, "artist", ALBUM_PAGES_SHOWN, musicWebIdle),
            ),
          ],
    ),
    ...(told === null ? [] : [artistBios.warm(told, () => findArtistBio(musicWebIdle, told))]),
  ]);

  return read.every(Boolean);
};

const warmLibraryArtists = createAlbumWarmer({
  shown: async () =>
    (await musicLibrary.listArtists(asTheServer, { limit: ARTISTS_WARMED }))
      .toSorted((one, other) => other.trackCount - one.trackCount)
      .map((artist) => artist.id),
  warm: warmArtistPage,
});

const ARTISTS_WARMED_FIRST_AFTER_MS = 10 * 60 * 1000;

const ARTISTS_WARMED_EVERY_MS = 24 * 60 * 60 * 1000;

/**
 * Reads ahead the pages of the library's artists, most played first, and tries again in a while
 * where a site turned it away. What is still kept is not read again, so after the first time only
 * new artists, and those whose answers have run out, are asked about.
 */
const warmTheLibrarysArtists = () => {
  void warmLibraryArtists()
    .then((outcome) => {
      if (outcome === "stopped") {
        setTimeout(warmTheLibrarysArtists, WARMS_AGAIN_AFTER_A_REFUSAL_MS).unref();
      }
    })
    .catch((error: Error) => {
      log.warn("catalogue", `could not read ahead the library's artists: ${error.message}`);
    });
};

setTimeout(warmTheLibrarysArtists, ARTISTS_WARMED_FIRST_AFTER_MS).unref();
setInterval(warmTheLibrarysArtists, ARTISTS_WARMED_EVERY_MS).unref();

const discoveredShelves = createDiscoveredShelves(discovery);

const updateChecker = createUpdateChecker({
  current: SERVER_VERSION,
  isEnabled: env.CHECK_FOR_UPDATES,
});

/**
 * Asks GitHub about new releases in the background whenever what it said last has run out, so the
 * admin area answers from what it already knows rather than waiting on GitHub.
 */
const checkForUpdates = () => {
  void updateChecker.read().catch((error: Error) => {
    log.warn("server", `could not check for updates: ${error.message}`);
  });
};

if (env.CHECK_FOR_UPDATES) {
  setTimeout(checkForUpdates, CHECKS_FOR_UPDATES_AFTER_MS).unref();
  setInterval(checkForUpdates, CHECKS_FOR_UPDATES_EVERY_MS).unref();
}

/**
 * Reads the Discover page's shelves again in the background, so whoever opens it next is answered
 * from what is kept rather than waiting on the catalogues.
 */
const refreshDiscovery = () => {
  void libraryService
    .list(asTheServer)
    .then(async (libraries) => discoveredShelves.refresh(new Set(requestableKindsOf(libraries))))
    .catch((error: Error) => {
      log.warn("catalogue", `could not read the Discover shelves: ${error.message}`);
    });
};

if (requestsClient !== null) {
  setTimeout(refreshDiscovery, REFRESHES_DISCOVERY_AFTER_MS).unref();
  setInterval(refreshDiscovery, REFRESHES_DISCOVERY_EVERY_MS).unref();
}

/**
 * The Discord ID on an account, where its owner gave one.
 *
 * @param userId - The account.
 * @returns The ID, or nothing.
 */
const discordIdOf = async (userId: string): Promise<string | null> => {
  const [found] = await db
    .select({ discordId: user.discordId })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  return found?.discordId ?? null;
};

const describeForWebhooks = createWebhookRequestReader(discordIdOf);

/**
 * What a webhook says about the request an event belongs to, read from the requests service, or
 * nothing where it cannot be read.
 *
 * @param requestId - The request.
 * @returns It, as webhooks carry it.
 */
const webhookRequestFor = async (requestId: string): Promise<WebhookRequest | null> => {
  const found = await requestsClient?.findRequest(requestId);

  return found?.kind === "answered" ? describeForWebhooks(found.value) : null;
};

const LINKS_TO_ARRIVALS: Record<MediaRequestKind, (mediaId: string) => string> = {
  film: (mediaId) => `/?item=${mediaId}`,
  series: (mediaId) => `/?show=${mediaId}`,
  artist: (mediaId) => `/audio?listen=album:${mediaId}`,
  album: (mediaId) => `/audio?listen=album:${mediaId}`,
  song: (mediaId) => `/audio?listen=album:${mediaId}`,
  book: (mediaId) => `/?book=${mediaId}`,
  bookSeries: (mediaId) => `/?book=${mediaId}`,
};

/**
 * What a request that has arrived is shown with among the notifications: the film's poster, the
 * programme's by way of one of its episodes, the album's cover, the book's.
 *
 * @param kind - What was asked for.
 * @param mediaId - The film, the series, the album or the book the library found.
 * @returns The picture, or nothing where a programme has no episode to show it by.
 */
const pictureOfArrival = async (
  kind: MediaRequestKind,
  mediaId: string,
): Promise<NotificationPicture | null> => {
  switch (kind) {
    case "film":
      return { kind: "title", mediaId };
    case "series": {
      const [episode] = await libraryService.itemsForShare({
        kind: "series",
        mediaId: null,
        seriesId: mediaId,
      });

      return episode === undefined ? null : { kind: "title", mediaId: episode.id };
    }
    case "artist":
    case "album":
    case "song":
      return { kind: "album", albumId: mediaId };
    case "book":
    case "bookSeries":
      return { kind: "book", bookId: mediaId };
  }
};

/**
 * Ties a request to the item the library found it as, and tells whoever asked that it is ready —
 * in the app, and by push where they chose — and anything subscribed, where this is what made it
 * ready rather than a scan of the library that got there first.
 *
 * @param filed - The request, as it was filed.
 * @param mediaId - The film, the series, or the album the library found.
 */
const sayARequestArrived = async (
  filed: { id: string; kind: MediaRequestKind; title: string },
  mediaId: string,
): Promise<void> => {
  if (requestsClient === null) {
    return;
  }

  const before = await requestsClient.findRequest(filed.id);
  const arrived = await requestsClient.requestArrived(filed.id, mediaId);

  if (arrived.kind !== "answered") {
    log.warn("requests", `${filed.title} is in the library, but the requests service was not told`);

    return;
  }

  if (arrived.value.newlyAvailable > 0) {
    await tellOfArrival(
      before.kind === "answered" ? before.value : null,
      arrived.value.request,
      mediaId,
    );
  }

  for (const version of arrived.value.versionsArrived) {
    await tellOfVersion(arrived.value.request, version, mediaId);
  }
};

const heldEpisodes = createDatabaseHeldEpisodes(db);

const arrivalLookup = createDatabaseCatalogueLookup(db);

const heldSeasonMatches = createDatabaseHeldSeasonMatches(db);

/**
 * Forgets what a season was matched to once requests for the show itself have replaced every file
 * it was said of, and reads those files again as the show's own episodes.
 *
 * @param requests - Every request.
 */
const forgetOutlivedSeasonMatches = async (requests: readonly MediaRequest[]): Promise<void> => {
  const outlived = await outlivedSeasonMatches({
    matches: await heldSeasonMatches(),
    requests,
    originsOf: async (paths) => {
      const answer = await requestsClient?.filedOrigins(paths);

      return answer?.kind === "answered" ? answer.value : {};
    },
  });

  for (const mediaId of outlived) {
    await libraryService.chooseSeasonSource?.(mediaId, null);
    log.info(
      "requests",
      `forgot what a season was matched to, since requests replaced its files: ${mediaId}`,
    );
  }
};

/**
 * Looks in the libraries for everything requested and still awaited, and marks what is there now
 * as arrived — so whatever a connected app imported, somebody put there by hand or another server
 * brought over arrives as surely as what Valence filed itself — telling whoever asked only of
 * what had not arrived before.
 */
const matchArrivedRequests = async (): Promise<void> => {
  if (requestsClient === null) {
    return;
  }

  const listed = await requestsClient.listRequests();

  if (listed.kind !== "answered") {
    return;
  }

  for (const { request, arrivals } of await matchArrivals({
    requests: listed.value,
    lookup: arrivalLookup,
    heldEpisodes,
  })) {
    const arrived = await requestsClient.requestArrivedInLibrary(request.id, arrivals);

    if (arrived.kind !== "answered") {
      continue;
    }

    if (arrived.value.newlyAvailable > 0) {
      await tellOfArrival(request, arrived.value.request, arrivals.mediaId);
    }

    for (const version of arrived.value.versionsArrived) {
      await tellOfVersion(arrived.value.request, version, arrivals.mediaId);
    }
  }

  await forgetOutlivedSeasonMatches(listed.value);
};

const libraryHolds = createDatabaseLibraryHolds(db);

/**
 * Follows every request whose film, series, album or song has left the library under the id it
 * arrived as: to the item a scan found it as instead, or, where the library holds it no more, back to
 * failed, so nobody is sent to something that is not there and nothing fetches it again unasked.
 */
const matchDepartedRequests = async (): Promise<void> => {
  if (requestsClient === null) {
    return;
  }

  const listed = await requestsClient.listRequests();

  if (listed.kind !== "answered") {
    return;
  }

  await tellRequestsTheyLeft(
    await matchDepartures({
      requests: listed.value,
      held: libraryHolds,
      lookup: arrivalLookup,
    }),
  );
};

/**
 * Follows every request answered by a film or series that a correction has just said is another
 * title, so the catalogue stops saying the wrong title is here.
 *
 * @param heldAs - The catalogue id each film or series read again is held as now.
 */
const followRematchedRequests = async (
  heldAs: ReadonlyMap<string, string | null>,
): Promise<void> => {
  if (requestsClient === null || heldAs.size === 0) {
    return;
  }

  const listed = await requestsClient.listRequests();

  if (listed.kind !== "answered") {
    return;
  }

  await tellRequestsTheyLeft(
    await matchRematches({ requests: listed.value, heldAs, lookup: arrivalLookup }),
  );
};

/**
 * Tells the requests service that the titles some requests were answered with have left the
 * library, or are held as something else now, and every open page that the requests changed.
 *
 * @param departed - Each request whose title left, and what it is held as now, if anything.
 */
const tellRequestsTheyLeft = async (departed: readonly Departure[]): Promise<void> => {
  if (requestsClient === null || departed.length === 0) {
    return;
  }

  for (const { request, mediaId } of departed) {
    const left = await requestsClient.requestLeft(request.id, { mediaId });

    if (left.kind !== "answered") {
      log.warn(
        "requests",
        `${request.title} left the library, but the requests service was not told`,
      );
    }
  }

  sayRequestsChanged();
};

const toldElsewhere = new Map<string, Set<string>>();

/**
 * Tells whoever asked for a film or a series that a linked server now has it, so they can watch it
 * from there — once for each of them, so somebody who asks after the first word still hears it —
 * leaving the request standing, since this server's own queue
 * answers to this server's admin. Where that admin chose to, the request is dropped instead, saying
 * which server has it.
 */
const tellOfLinkedArrivals = async (): Promise<void> => {
  if (requestsClient === null) {
    return;
  }

  const listed = await requestsClient.listRequests();

  if (listed.kind !== "answered") {
    return;
  }

  const waiting = listed.value.filter(
    (request) =>
      (request.kind === "film" || request.kind === "series") &&
      request.tmdbId !== null &&
      request.items.some((item) => item.state !== "available"),
  );
  const elsewhere = await arrivalLookup.elsewhere(
    waiting.flatMap((request) => (request.tmdbId === null ? [] : [request.tmdbId.toString()])),
  );
  const { dropsRequestsElsewhere } = await linkService.identity();

  for (const request of waiting) {
    const found = request.tmdbId === null ? undefined : elsewhere.get(request.tmdbId.toString());
    const key = `${request.id}\n${found?.fromServer ?? ""}`;
    const told = toldElsewhere.get(key);
    const untold = askersOf(request)
      .map((asker) => asker.id)
      .filter((id) => told?.has(id) !== true);

    if (found === undefined || untold.length === 0) {
      continue;
    }

    toldElsewhere.set(key, new Set([...(told ?? []), ...untold]));

    if (told === undefined && dropsRequestsElsewhere) {
      await requestsClient.refuseRequest(
        request.id,
        t("server.main.nameHasItAlready", { name: found.fromServer }),
      );
    }

    await notifyHousehold({
      store: notifications,
      event: "requests.available",
      title: toMessage("server.main.titleIsOnName", {
        title: request.title,
        name: found.fromServer,
      }),
      body: toMessage("server.main.youAskedForTitleNameHasIt", {
        title: request.title,
        name: found.fromServer,
      }),
      link: LINKS_TO_ARRIVALS[request.kind](found.mediaId),
      vapid: await readPushKeys(),
      phones,
      only: untold,
      profilesOf: askingProfilesOf(askersOf(request)),
      onProblem: (reason) => {
        log.error("requests", `telling those who asked for ${request.title}: ${reason}`);
      },
      announce: (userIds) => {
        realtime.publish(
          "notifications",
          { event: "requests.available" },
          { kind: "accounts", accountIds: [...userIds] },
        );
      },
    });
  }
};

/**
 * Tells whoever asked for something that it is ready — in the app, and by push where they chose —
 * and anything subscribed. A title only followed, which nobody asked for, arrives quietly, and so
 * does a series only part of which is here, so it is said once, when the rest is, and not again for
 * episodes that arrive after it was whole.
 *
 * @param before - The request before this arrival, or nothing where it could not be read.
 * @param filed - The request, as it stands now it has arrived.
 * @param mediaId - The film, the series, or the album the library found.
 */
const tellOfArrival = async (
  before: MediaRequest | null,
  filed: MediaRequest,
  mediaId: string,
): Promise<void> => {
  const { requestedBy } = filed;

  sayRequestsChanged();

  if (!isAllHere(filed)) {
    log.info("requests", `${filed.title} is partly in the library, and more of it is on its way`);

    return;
  }

  if (!isNewlyAllHere(before, filed)) {
    log.info("requests", `more of ${filed.title} is in the library, which was already whole`);

    return;
  }

  if (filed.origin === "monitored") {
    log.info("requests", `${filed.title} is in the library, as it was followed`);

    return;
  }

  log.info("requests", `${filed.title} is in the library, as ${requestedBy.name} asked`);

  await events.publish({
    event: "requests.available",
    data: {
      title: filed.title,
      requestedBy: requestedBy.name,
      ...askerFieldsOf(requestedBy),
      mediaId,
      request: await describeForWebhooks(filed),
    },
  });
  const profiles = requestsClient === null ? null : await requestsClient.listProfiles();
  const keptBelow = askersKeptBelow(filed, profiles?.kind === "answered" ? profiles.value : []);
  const told = new Set(keptBelow.map((asker) => asker.id));
  const vapid = await readPushKeys();
  const picture = await pictureOfArrival(filed.kind, mediaId);
  const tell = (only: string[], body: Message, askers: readonly Requester[]) =>
    notifyHousehold({
      store: notifications,
      event: "requests.available",
      title: toMessage("server.main.titleIsReady", { title: filed.title }),
      body,
      link: LINKS_TO_ARRIVALS[filed.kind](mediaId),
      picture,
      vapid,
      phones,
      only,
      profilesOf: askingProfilesOf(askers),
      onProblem: (reason) => {
        log.error("requests", `telling those who asked for ${filed.title}: ${reason}`);
      },
      announce: (userIds) => {
        realtime.publish(
          "notifications",
          { event: "requests.available" },
          { kind: "accounts", accountIds: [...userIds] },
        );
      },
    });

  await tell(
    askersOf(filed)
      .map((asker) => asker.id)
      .filter((id) => !told.has(id)),
    toMessage("server.main.titleWhichYouAskedForIs", { title: filed.title }),
    askersOf(filed),
  );

  for (const asker of keptBelow) {
    await tell(
      [asker.id],
      toMessage("server.main.titleIsReadyInProfile", {
        title: filed.title,
        current: filed.profileName ?? "",
        asked: asker.profileName ?? "",
      }),
      [asker],
    );
  }
};

/**
 * Tells those who asked for a film at the profile a further version of it was kept at that this
 * version is here too — and nobody else, who were told when it first arrived.
 *
 * @param filed - The request.
 * @param profileId - The profile the version arrived at.
 * @param mediaId - The film.
 */
const tellOfVersion = async (
  filed: MediaRequest,
  profileId: string,
  mediaId: string,
): Promise<void> => {
  const askers = filed.alsoAskedBy.filter((asker) => asker.profileId === profileId);
  const profile = askers.find((asker) => asker.profileName !== undefined)?.profileName ?? "";

  if (askers.length === 0) {
    return;
  }

  await notifyHousehold({
    store: notifications,
    event: "requests.available",
    title: toMessage("server.main.titleIsReady", { title: filed.title }),
    body: toMessage("server.main.titleIsNowAlsoInProfile", { title: filed.title, profile }),
    link: LINKS_TO_ARRIVALS[filed.kind](mediaId),
    vapid: await readPushKeys(),
    phones,
    only: askers.map((asker) => asker.id),
    profilesOf: askingProfilesOf(askers),
    onProblem: (reason) => {
      log.error("requests", `telling those who asked for ${filed.title} again: ${reason}`);
    },
    announce: (userIds) => {
      realtime.publish(
        "notifications",
        { event: "requests.available" },
        { kind: "accounts", accountIds: [...userIds] },
      );
    },
  });
};

/**
 * Finds where an item's file is on disk, which is what the subtitle services need before they can
 * look beside it or inside it.
 *
 * @param mediaId - The item.
 * @returns Its path, or null where the catalogue has no such item.
 */
const findMediaPath = async (mediaId: string): Promise<string | null> => {
  const rows = await db
    .select({ path: mediaItem.path })
    .from(mediaItem)
    .where(eq(mediaItem.id, mediaId))
    .limit(1);

  const path = rows[0]?.path ?? null;

  return path === null || readStreamedPath(path) !== null ? null : path;
};

/**
 * Reports a subtitle that could not be read, without failing the request that found it. A file with
 * a broken subtitle track should still play; the operator is told, and the viewer is not.
 *
 * @param path - The file the problem was in.
 * @param reason - What went wrong.
 */
const reportSubtitleProblem = (path: string, reason: Message): void => {
  log.warn("scanner", `subtitles: ${path}: ${reason.message}`);
};

const ownSubtitles = createLayeredSubtitleService([
  createSidecarSubtitleService({
    media: {
      findPath: findMediaPath,
      findParts: async (mediaId) => {
        const path = await findMediaPath(mediaId);

        return path === null ? [] : ((await partsOf(path)) ?? []);
      },
    },
    onProblem: reportSubtitleProblem,
  }),
  createEmbeddedSubtitleService({
    media: {
      find: async (mediaId) => {
        const item = await libraryService.getMedia(mediaId);
        const path = await findMediaPath(mediaId);

        return item === null || path === null ? null : { path, streams: item.subtitleStreams };
      },
    },
    transcoder,
    canBurnImageSubtitles: async () =>
      transcoder
        .capabilities()
        .then((found) => found.canBurnImageSubtitles)
        .catch(() => false),
    onProblem: reportSubtitleProblem,
  }),
]);

const foundSubtitles = createLayeredSubtitleService([
  createFetchedSubtitleService(fetchedSubtitles),
  ownSubtitles,
]);

/**
 * The first sound a title would play, which is the one Whisper listens to.
 *
 * @param mediaId - The title.
 * @returns Its file and the sound's stream, or nothing for a title that cannot be found.
 */
const soundToListenTo = async (mediaId: string) => {
  const item = await libraryService.getMedia(mediaId);
  const path = await findMediaPath(mediaId);
  const sound = item?.audioStreams.find((stream) => stream.isDefault) ?? item?.audioStreams[0];

  return item === null || path === null ? null : { path, audioStreamIndex: sound?.index ?? null };
};

const NEWEST_TITLES_TO_WRITE_FOR = 400;

const readSubtitleSettings = async () =>
  SubtitleSettingsSchema.catch(SUBTITLE_DEFAULTS).parse((await settings.read()).subtitles);

const writtenSubtitles = createGeneratedSubtitleService({
  media: { find: soundToListenTo },
  transcoder,
  settings: readSubtitleSettings,
  others: (mediaId) => foundSubtitles.list(mediaId),
});

const subtitleService = createLayeredSubtitleService([foundSubtitles, writtenSubtitles]);

const audiobookCatalogue = createAudiobookCatalogue(musicWeb, hardcoverFetch, async () => {
  const current = await settings.read();

  return { region: current.certificationRegion, hardcoverKey: current.hardcoverKey };
});

const chapterFinder = createChapterFinder({
  store: chapterTitles,
  readSettings: async () => (await settings.read()).chapters,
  readContents: async (path) => {
    const opened = await openBookFile(path);

    return opened?.layout === "reflow" ? opened.readContents() : null;
  },
  lookUp: async (bookId) => {
    const subject = await bookService.readMatchSubject(bookId);

    return subject === null ? null : findOnlineChapters(audiobookCatalogue, subject);
  },
  readListener: async () => {
    const { hearMoment } = transcoder;

    if (hearMoment === undefined || !(await transcoder.capabilities()).canWriteSubtitles) {
      return null;
    }

    const { whisperModel } = await readSubtitleSettings();

    return (path, startSeconds, durationSeconds) =>
      hearMoment({
        inputPath: path,
        startSeconds,
        durationSeconds,
        model: whisperModel,
        language: null,
      });
  },
  readLooks:
    transcoder.creditFrames === undefined
      ? null
      : (path) =>
          transcoder.creditFrames?.({ inputPath: path, startSeconds: 0 }) ?? Promise.resolve([]),
  now: () => new Date(),
  onProblem: (path, reason) => {
    log.warn("scanner", `chapters: ${path}: ${reason}`);
  },
});

const subtitleWritingSweep = createSubtitleWritingSweep({
  newest: () => newestTitles(db, NEWEST_TITLES_TO_WRITE_FOR),
  isOn: async () => (await readSubtitleSettings()).writesSubtitles,
  hasOwnSubtitles: async (mediaId) =>
    ((await libraryService.getMedia(mediaId))?.subtitleStreams.length ?? 0) > 0,
  write: async (mediaId) => (await writtenSubtitles.list(mediaId))?.length === 0,
});

const subtitleSweep = createSubtitleSweep({
  db,
  finder: subtitleFinder,
  store: fetchedSubtitles,
  ownLanguages: async (mediaId) =>
    ((await ownSubtitles.list(mediaId)) ?? []).flatMap((track) =>
      track.language === null ? [] : [track.language],
    ),
});

const segmentService = createDatabaseSegmentService(
  db,
  async () => (await settings.read()).chapters.splitsAtScenes,
);

const audioMatcher = createThreadedAudioMatcher();

const segmentProviders = [
  createFingerprintSegmentProvider({
    transcoder,
    matcher: audioMatcher,
    onProblem: (path, reason) => {
      log.warn("scanner", `segments ${path}: ${reason.message}`);

      const jobRunId = jobIdInScope();

      if (jobRunId !== null) {
        void jobHistory.recordIssue({ jobRunId, path, reason }).catch(() => {});
      }
    },
  }),
];

const creditProviders = [
  createCreditsSegmentProvider({
    transcoder,
    matcher: audioMatcher,
    onProblem: (path, reason) => {
      log.warn("scanner", `credits ${path}: ${reason.message}`);

      const jobRunId = jobIdInScope();

      if (jobRunId !== null) {
        void jobHistory.recordIssue({ jobRunId, path, reason }).catch(() => {});
      }
    },
  }),
];

const images = createImageCache({
  directory: env.IMAGE_CACHE_DIR,
  publish: { directory: join(env.IMAGE_CACHE_DIR, "public"), nameOf: artworkNames.nameOf },
  fetchImpl: async (url) =>
    (await readLocalPicture(url, artworkUploads)) ??
    (readLinkedAddress(url) === null
      ? fetch(url)
      : ((await linkedAsker.askAt(url)) ?? new Response(null, { status: 502 }))),
  onProblem: (url, reason) => {
    log.warn("scanner", `artwork ${url}: ${reason.message}`);

    const jobRunId = jobIdInScope();

    if (jobRunId !== null) {
      void jobHistory.recordIssue({ jobRunId, path: url, reason }).catch(() => {});
    }
  },
});

const onScreenStore = createOnScreenStore(db);

const wantsOnScreen = async () => {
  const { findsFaces, findsSongs } = await settings.read();

  return { faces: findsFaces, songs: findsSongs };
};

const onScreenService = createOnScreenService({
  store: onScreenStore,
  wants: wantsOnScreen,
  findSongs: musicPlaylists.findSongs,
  listTracks: musicLibrary.listTracks,
});

const onScreenSweep = createOnScreenSweep({
  store: onScreenStore,
  wants: wantsOnScreen,
  findFaces: createFaceFinder({ transcoder, readPhoto: (url) => images.read(url) }),
  findSongs: createSongFinder({
    transcoder,
    soundtrackOf: (title) => findSoundtrack(musicWeb, title),
    fileOf: async (songs) => {
      const everybody = { kind: "server" } as const;
      const ids = await musicPlaylists.findSongs(everybody, songs);

      return Promise.all(
        ids.map(async (id) =>
          id === null ? null : ((await musicLibrary.readTrackFile(everybody, id))?.path ?? null),
        ),
      ).then((paths) => paths.map((path) => (path === null || !isAbsolute(path) ? null : path)));
    },
    readPreview: (url) => musicWeb.bytes(url),
    audioStreamIndexOf: async (mediaId) =>
      (await soundToListenTo(mediaId))?.audioStreamIndex ?? null,
  }),
  isThere,
  onProblem: (path, reason) => {
    log.warn("scanner", `on screen ${path}: ${reason.message}`);

    const jobRunId = jobIdInScope();

    if (jobRunId !== null) {
      void jobHistory
        .recordIssue({ jobRunId, path, reason: reasonOfMediaServiceFailure(reason) })
        .catch(() => {});
    }
  },
});

const RAW_COPIES_LET_GO = join(env.IMAGE_CACHE_DIR, ".raw-local-copies-let-go");

if (!(await isThere(RAW_COPIES_LET_GO))) {
  void (async () => {
    const forgottenRawCopies = await forgetRawLocalCopies(await listArtworkUrls(), {
      directory: env.IMAGE_CACHE_DIR,
      nameFor: images.nameFor,
      forget: images.forget,
    });

    await writeFile(RAW_COPIES_LET_GO, "");

    if (forgottenRawCopies > 0) {
      log.info(
        "server",
        `image cache: ${forgottenRawCopies.toString()} copied picture(s) from this server let go, to be cleaned`,
      );
    }
  })().catch((error: Error) => {
    log.warn(
      "server",
      `image cache: copied pictures from this server could not be checked: ${error.message}`,
    );
  });
}

const bookPagesDir = join(env.IMAGE_CACHE_DIR, "books");

const artworkUsage = createDiskUsage({ measure: () => measureArtwork(env.IMAGE_CACHE_DIR) });

const bookPageUsage = createDiskUsage({ measure: () => measureBookPages(bookPagesDir) });

artworkUsage.watch();
void artworkUsage.refresh();
bookPageUsage.watch();
void bookPageUsage.refresh();

const playbackService = createPlaybackService({
  subtitles: subtitleService,
  readFromDisk: readMediaFile,
  readSessionFromDisk: readSessionFiles,
  media: {
    findForPlayback: async (mediaId) => {
      const item = await libraryService.getMedia(mediaId);

      if (item === null) {
        return null;
      }

      const rows = await db
        .select({
          path: mediaItem.path,
          defaultAudioLanguage: library.defaultAudioLanguage,
          generation: library.generation,
          atSeconds: mediaPreviewOverride.atSeconds,
          clipSeconds: mediaPreviewOverride.durationSeconds,
        })
        .from(mediaItem)
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .leftJoin(
          mediaPreviewOverride,
          and(
            eq(mediaPreviewOverride.libraryId, mediaItem.libraryId),
            eq(mediaPreviewOverride.path, mediaItem.path),
          ),
        )
        .where(and(eq(mediaItem.id, mediaId), isNotExcluded()))
        .limit(1);

      const row = rows[0];

      if (row === undefined) {
        return null;
      }

      const kept = await db
        .select()
        .from(mediaRendition)
        .where(eq(mediaRendition.mediaItemId, mediaId));
      const parts = await db
        .select({ position: mediaPart.position })
        .from(mediaPart)
        .where(eq(mediaPart.mediaItemId, mediaId));

      return {
        item,
        path: row.path,
        isSplit: parts.length > 1,
        defaultAudioLanguage: row.defaultAudioLanguage,
        generation: row.generation,
        previewMoment:
          row.atSeconds === null
            ? null
            : { atSeconds: row.atSeconds, durationSeconds: row.clipSeconds },
        renditions: kept.map((one) => ({
          id: one.id,
          path: one.path,
          item: MediaItemSchema.parse({ ...one, id: one.id, title: item.title }),
        })),
      };
    },
  },
  transcoder,
  sessionUrlPrefix: "/api/playback/session",
  directUrlPrefix: "/api/playback",
  trickplayUrlPrefix: "/api/playback/trickplay",
  forcedAccel: async () => (await settings.read()).hardwareAccel,
  placement: () => readPlacement(() => settings.read(), transcoder),
  previewQuality: async () => (await settings.read()).previewQuality,
  usesShortSegments: async () => (await settings.read()).usesShortSegments,
  usesKeyframeThumbnails: async () => (await settings.read()).usesKeyframeThumbnails,
});

const downloadService = createDownloadService({
  db,
  media: {
    findForPlayback: async (mediaId) => {
      const item = await libraryService.getMedia(mediaId);

      if (item === null) {
        return null;
      }

      const rows = await db
        .select({
          path: mediaItem.path,
          sizeBytes: mediaItem.sizeBytes,
          generation: library.generation,
          defaultAudioLanguage: library.defaultAudioLanguage,
        })
        .from(mediaItem)
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .where(and(eq(mediaItem.id, mediaId), eq(library.isStreamed, false), isNotExcluded()))
        .limit(1);

      const row = rows[0];

      if (row === undefined) {
        return null;
      }

      const kept = await db
        .select()
        .from(mediaRendition)
        .where(eq(mediaRendition.mediaItemId, mediaId));

      return {
        item,
        path: row.path,
        sizeBytes: row.sizeBytes,
        generation: row.generation,
        defaultAudioLanguage: row.defaultAudioLanguage,
        renditions: kept.map((one) => ({
          id: one.id,
          path: one.path,
          item: MediaItemSchema.parse({ ...one, id: one.id, title: item.title }),
        })),
      };
    },
    titleOf: async (mediaId) => (await libraryService.getMedia(mediaId))?.title ?? null,
    episodesOf: async (seriesId) =>
      (await libraryService.itemsForShare({ kind: "series", mediaId: null, seriesId })).map(
        (item) => ({ id: item.id, title: item.title }),
      ),
    seriesOf: async (mediaId) => {
      const seriesId = await libraryService.seriesOf(mediaId);

      return seriesId === null ? null : await libraryService.getSeries(seriesId);
    },
    keepingProfile,
  },
  transcoder: linkedRenditions(transcoder, linkedAsker),
  capabilities: async () => transcoder.capabilities(),
  forcedAccel: async () => (await settings.read()).hardwareAccel,
});

const watchedDownloads = new Set<string>();

followTheDownloads({
  follow: () => downloadService.follow(),
  onFollowed: async (followed) => {
    realtime.publish(
      "keeping",
      { changed: true },
      { kind: "accounts", accountIds: [...new Set(followed.map((one) => one.accountId))] },
    );

    for (const { download, problem } of followed) {
      if (download.state === "preparing" && !watchedDownloads.has(download.id)) {
        watchedDownloads.add(download.id);
        void jobs
          .enqueue(
            PREPARE_DOWNLOAD_JOB,
            { downloadId: download.id, subject: download.title },
            download.id,
          )
          .catch(() => {
            watchedDownloads.delete(download.id);
          });
      } else if (download.state !== "preparing") {
        watchedDownloads.delete(download.id);
      }

      if (download.state === "failed") {
        log.warn(
          "playback",
          `downloads: ${download.title} could not be prepared: ${problem?.message ?? download.failure?.message ?? "no reason given"}`,
        );
      } else if (download.state === "ready") {
        log.info("playback", `downloads: ${download.title} is ready to keep`);
      }
    }

    for (const { accountId, download } of followed.filter((one) => one.isNowReady)) {
      await notifyHousehold({
        store: notifications,
        event: "downloads.ready",
        title: toMessage("server.main.titleIsReadyToKeep", { title: download.title }),
        body: toMessage("server.main.titleHasBeenPreparedAndThe", { title: download.title }),
        link: null,
        vapid: await readPushKeys(),
        phones,
        only: [accountId],
        onProblem: (reason) => {
          log.error("playback", `saying ${download.title} is ready: ${reason}`);
        },
        announce: (userIds) => {
          realtime.publish(
            "notifications",
            { event: "downloads.ready" },
            { kind: "accounts", accountIds: [...userIds] },
          );
        },
      });
    }
  },
  onProblem: (reason) => {
    log.error("playback", `following what is being prepared: ${reason}`);
  },
});

const PRE_TRANSCODE_PHASES = {
  off: "server.jobs.phase.preTranscodeOff",
  paused: "server.jobs.phase.preTranscodePaused",
  outsideTheWindow: "server.jobs.phase.preTranscodeOutsideTheWindow",
  underWay: "server.jobs.phase.preTranscodeUnderWay",
  queued: "server.jobs.phase.preTranscodeQueued",
  nothingLeft: "server.jobs.phase.preTranscodeNothingLeft",
} as const;

const reencodeService = createDatabaseReencodeService({
  db,
  media: {
    findForReencode: async (mediaId) => {
      const item = await libraryService.getMedia(mediaId);

      if (item === null) {
        return null;
      }

      const rows = await db
        .select({
          path: mediaItem.path,
          libraryId: mediaItem.libraryId,
          libraryPath: library.path,
          seriesTitle: mediaItem.seriesTitle,
        })
        .from(mediaItem)
        .innerJoin(library, eq(library.id, mediaItem.libraryId))
        .where(and(eq(mediaItem.id, mediaId), eq(library.isStreamed, false), isNotExcluded()))
        .limit(1);

      const row = rows[0];
      const parts = await db
        .select({ position: mediaPart.position })
        .from(mediaPart)
        .where(eq(mediaPart.mediaItemId, mediaId));

      return row === undefined
        ? null
        : {
            item,
            title: item.title,
            seriesTitle: row.seriesTitle,
            path: row.path,
            libraryId: row.libraryId,
            libraryPath: row.libraryPath,
            isSplit: parts.length > 1,
          };
    },
  },
  transcoder,
  capabilities: async () => transcoder.capabilities(),
  forcedAccel: async () => (await settings.read()).hardwareAccel,
  isBeingWatched: (mediaId) => presence.list().some((entry) => entry.playback?.mediaId === mediaId),
  awaitingReviewCap: async () => (await settings.read()).reencodesAwaitingReviewCap,
  afterChange: async (mediaItemId) => {
    await libraryService.rebuildArtefacts(mediaItemId);

    realtime.publish("media", { event: "changed", mediaId: mediaItemId }, { kind: "everyone" });
  },
  onProblem: (what, reason) => {
    log.warn("jobs", `re-encoding ${what}: ${reason.message}`);
  },
});

const preTranscodingService = createPreTranscodingService({
  db,
  reencodes: reencodeService,
  settings: {
    read: async () => (await settings.read()).preTranscoding,
    write: async (next) => {
      await settings.write({ preTranscoding: next });
    },
  },
  timezone: readJobsTimezone,
  onQueued: () => {
    void jobs.enqueue(REENCODE_JOB, {}, REENCODE_JOB);
  },
});

/**
 * Downloads the plugin catalogue, its signature or a package from wherever the catalogue says,
 * over HTTPS to a public address only. Where it came from is not what makes it trusted; the
 * signatures checked afterwards are.
 *
 * @param url - What to download.
 * @param mostBytes - The most that will be read.
 * @returns What was downloaded, or nothing where it could not be.
 */
const downloadForPlugins = async (url: string, mostBytes: number): Promise<Uint8Array | null> => {
  try {
    const answer = await createPluginFetch({
      pluginId: "catalogue",
      hosts: "any",
      mostBytes,
    }).fetchBytes(url);

    return answer.status === 200 ? new Uint8Array(answer.body) : null;
  } catch {
    return null;
  }
};

/**
 * Starts the plugins, once the application can say how a plugin asks for something on somebody's
 * behalf. To a plugin that has not said it is suitable for children, or that the account's owner
 * turned off for one, a child's profile does not exist.
 *
 * @param requests - How a plugin searches the catalogues and asks for something.
 * @returns The plugins.
 */
const startPlugins = (
  requests: Parameters<typeof createPluginHost>[0]["requests"],
): PluginService => {
  const media = createDatabaseMediaRefs(db);
  const trustedKeys = createTrustedKeys({
    official: OFFICIAL_PLUGIN_KEYS,
    variable: env.VALENCE_PLUGIN_TRUSTED_KEYS,
    settings,
    log: (message) => {
      log.warn("plugins", message);
    },
  });
  const readProfile = async (profileId: string) => {
    const [found] = await db
      .select({
        id: viewerProfile.id,
        name: viewerProfile.name,
        accountId: viewerProfile.userId,
        isChild: viewerProfile.isKids,
      })
      .from(viewerProfile)
      .innerJoin(user, eq(user.id, viewerProfile.userId))
      .where(and(eq(viewerProfile.id, profileId), or(isNull(user.banned), eq(user.banned, false))))
      .limit(1);

    return found ?? null;
  };
  const tellFromPlugins = async (
    to: { accountId: string; profileId: string },
    note: { title: Message; body: Message; link: string | null },
  ) => {
    await notifyHousehold({
      store: notifications,
      event: "plugins.message",
      title: note.title,
      body: note.body,
      link: note.link,
      vapid: await readPushKeys(),
      phones,
      only: [to.accountId],
      profilesOf: new Map([[to.accountId, [to.profileId]]]),
      onProblem: (reason) => {
        log.warn("plugins", `a plugin's notification: ${reason}`);
      },
      announce: (userIds) => {
        realtime.publish(
          "notifications",
          { event: "plugins.message" },
          { kind: "accounts", accountIds: [...userIds] },
        );
      },
    });
  };
  const started = createPluginService({
    store: createDatabasePluginStore(db),
    host: createPluginHost({
      readProfile,
      lockedLibraries: async () => Object.keys(await readLibraryLocks(settings)),
      media,
      music: createPluginMusic({
        library: musicLibrary,
        details: media.details,
        findTrack: media.findTrack,
        plays: musicPlays,
        stories: musicServices.stories,
        listening: createAppListening({ presence, devices: musicServices.devices }),
      }),
      musicLibrary,
      favourites: createDatabaseFavouriteService(db),
      ratings: createDatabaseRatingService(db),
      durationOf: async (mediaId) => {
        const [found] = await db
          .select({ durationSeconds: mediaItem.durationSeconds })
          .from(mediaItem)
          .where(eq(mediaItem.id, mediaId))
          .limit(1);

        return found?.durationSeconds ?? null;
      },
      progress: createDatabaseWatchProgressService(db),
      viewingState: createDatabaseViewingState(db),
      history: historyService,
      playlists: musicServices.playlists,
      notify: (to, note) =>
        tellFromPlugins(to, {
          title: verbatimMessage(note.title),
          body: verbatimMessage(note.body),
          link: null,
        }),
      requests,
      publish: (occurrence) => events.publish(occurrence),
      jobs: {
        waiting: (pluginId) => jobs.countWaiting(RUN_PLUGIN_JOB, `plugin:${pluginId}`),
        enqueue: (job, afterSeconds, key) =>
          jobs.enqueueAfter(
            RUN_PLUGIN_JOB,
            { ...job, subject: `plugin:${job.pluginId}` },
            afterSeconds,
            key === null ? undefined : `${job.pluginId}:${key}`,
          ),
        progress: (jobId, pluginName, processed, total) => {
          jobs.reportProgress(jobId, verbatimMessage(pluginName), processed, total);
        },
      },
    }),
    catalogue: createCatalogueClient({
      url: env.VALENCE_PLUGIN_CATALOGUE_URL,
      download: downloadForPlugins,
      keys: OFFICIAL_PLUGIN_KEYS,
      trustedKeys: trustedKeys.all,
    }),
    keys: OFFICIAL_PLUGIN_KEYS,
    trustedKeys,
    sealingKey: sealingKeyFrom(env.BETTER_AUTH_SECRET),
    redirectUri: `${env.BETTER_AUTH_URL}/api/plugins/oauth/callback`,
    apiVersion: PLUGIN_API_VERSION,
    fetchFor: (pluginId, hosts, localOrigins = []) =>
      createPluginFetch({ pluginId, hosts, localOrigins, devHosts }),
    segmentsOf: (mediaId) => segmentService.list(mediaId),
    onConnectionLapsed: async (lapse) => {
      const profile = await readProfile(lapse.profileId);

      if (profile !== null && !profile.isChild) {
        await tellFromPlugins(
          { accountId: profile.accountId, profileId: profile.id },
          {
            title: toMessage("server.main.nameIsNoLongerConnected", { name: lapse.provider }),
            body: toMessage("server.main.pluginCanNoLongerUseYourNameConnection", {
              name: lapse.provider,
              plugin: lapse.plugin,
            }),
            link: lapse.link,
          },
        );
      }
    },
    cancelJobs: async (pluginId) => {
      await jobs.cancelFor(`plugin:${pluginId}`);
    },
    isJobCancelled: (jobId) => jobs.isCancelled(jobId),
    summariesOf: (viewer, ids) => readSummaries(db, viewer, ids, artworkAddressOf),
    enqueueSchedule: async (pluginId, scheduleId, afterSeconds) => {
      await jobs.enqueueAfter(
        RUN_PLUGIN_SCHEDULE_JOB,
        { pluginId, scheduleId },
        afterSeconds,
        `${pluginId}:${scheduleId}`,
      );
    },
    log: (level, message) => {
      log[level]("plugins", message);
    },
    announce: (change) => {
      realtime.publish("plugins", change, { kind: "everyone" });
    },
  });

  running.plugins = started;

  return started;
};

const bucketMounts = createBucketMounts({
  root: env.VALENCE_BUCKET_ROOT,
  cacheRoot: env.VALENCE_BUCKET_CACHE,
  machinery: createRcloneMachinery(env.VALENCE_RCLONE),
});

void settings
  .read()
  .then(async (saved) => bucketMounts.apply(StoredBucketsSchema.catch([]).parse(saved.buckets)))
  .catch((failure) => {
    log.warn("scanner", `buckets: could not be mounted: ${String(failure)}`);
  });

const setupLinks = createDatabaseSetupLinkService({ db, address: env.BETTER_AUTH_URL });

/**
 * Makes an account nobody can sign in to until its setup link is used.
 *
 * @param request - Its name, any username or address known, and who is adding it.
 * @returns What happened.
 */
const addAccountWithoutPassword = (request: AccountWithoutPasswordRequest) =>
  createAccountWithoutPassword(
    {
      auth,
      db,
      onMade: (userId, by) => {
        log.info("auth", `accounts: added ${userId} for ${by ?? "nobody"}, waiting for setup`);
      },
    },
    request,
  );

const serverFolders = [
  env.BACKUP_DIR,
  env.IMAGE_CACHE_DIR,
  env.PROFILE_IMAGE_DIR,
  env.VALENCE_BUCKET_CACHE,
  ...(env.SUBTITLE_DIR === undefined ? [] : [env.SUBTITLE_DIR]),
];

const importService = createImportService({
  db,
  serverFolders,
  store: createDatabaseImportStore(db),
  library: libraryService,
  profiles: profileService,
  favourites: createDatabaseFavouriteService(db),
  ratings: createDatabaseRatingService(db),
  playlists: musicServices.playlists,
  segments: segmentService,
  collections: collectionService,
  createAccountWithoutPassword: addAccountWithoutPassword,
  setupLinks,
  email: emailService,
  grantAdministrator: createAdministratorGrant(db, permissions),
  banAccount: createImportedAccountBan(db),
  tmdbOfTvdb: (tvdbId) => catalogueProvider.seriesOfTvdbId?.(tvdbId) ?? Promise.resolve(null),
  regions: async () => [(await settings.read()).certificationRegion, "US", "GB"],
  fetch,
  jobs,
  recordIssue: (jobRunId, path, reason) => {
    void jobHistory.recordIssue({ jobRunId, path, reason }).catch(() => {});
  },
  requestsReach: () =>
    requestsClient === null
      ? "off"
      : requests?.overview().isReachable === true
        ? "reachable"
        : "unreachable",
  log: (message) => {
    log.warn("jobs", message);
  },
});

const isTrustedProxy = trustedProxyCheck(env.TRUSTED_PROXIES);

const warnOfForwarding = createForwardingWarning({
  isTrustedProxy,
  warn: (address) => {
    log.warn(
      "server",
      `a request from ${address} said who it was forwarded for, but ${address} is not in TRUSTED_PROXIES, so it was counted as ${address}; if that is your reverse proxy, add it to TRUSTED_PROXIES`,
    );
  },
});

/**
 * Where a request came from, believing only the proxies this server trusts, and warning where an
 * untrusted one said who it forwarded.
 *
 * @param context - The request.
 * @returns The caller's address, or nothing where it cannot be told.
 */
const callerOf = (context: Context): string | null => {
  const { headers } = context.req.raw;
  const socketAddress = socketAddressOf(context);

  warnOfForwarding(headers, socketAddress);

  return clientAddressOf({ headers, socketAddress, isTrustedProxy });
};

const NOTHING_PROBED: MediaProbe = {
  container: "",
  durationSeconds: 0,
  bitrateKbps: null,
  video: null,
  audioStreams: [],
  chapters: [],
  subtitleStreams: [],
};

const streamService = createStreamService({
  offers: createStreamOffers({
    sources: async () =>
      running.plugins === null
        ? []
        : (
            await running.plugins.contributions({
              isAdmin: true,
              isChild: false,
              grants: new Set(),
            })
          ).sources.map((one) => ({
            pluginId: one.pluginId,
            sourceId: one.sourceId,
            title: one.title,
          })),
    askSource: (pluginId, sourceId) => startedPlugins().source(pluginId, sourceId),
    searchReleases: async (title) => {
      if (requestsClient === null || title.tmdbId === null) {
        return [];
      }

      const answer = await requestsClient.search({
        mode: "movie",
        tmdbId: Number(title.tmdbId),
        ...(title.imdbId === null ? {} : { imdbId: title.imdbId }),
        query: title.title,
      });

      return answer.kind === "answered" ? answer.value.releases : [];
    },
  }),
  films: streamedFilms,
  links: streamedLinks,
  source: (pluginId, sourceId) => startedPlugins().source(pluginId, sourceId),
  linkHostsOf: (pluginId) => startedPlugins().linkHostsOf(pluginId),
  register: async (key, remote) => {
    await mediaService.registerRemote?.(key, remote);
  },
  probeRemote: (key) =>
    mediaService.probeRemote === undefined
      ? Promise.reject(new MessageError(toMessage("server.main.thisMediaServiceCannotPlayRemote")))
      : mediaService.probeRemote(key),
  probeVersion: async () => (await mediaService.capabilities()).probeVersion,
  describeFilm: (title) =>
    catalogueProvider.describe({
      path: "",
      probe: NOTHING_PROBED,
      knownExternalId: title.tmdbId,
      knownExternalKind: "movie",
      title: title.title,
      year: title.year,
    }),
  upsert: createMediaStore(db, async () => (await settings.read()).certificationRegion).upsert,
  isOutOfReach: (viewer, mediaId) => libraryService.isOutOfReach(viewer, mediaId),
  mayWatch: (viewer, age) => mayWatchStreamedFilm(db, viewer, age),
  ageOf: async (metadata) =>
    certificationAgeOf(
      (await settings.read()).certificationRegion,
      metadata.certifications ?? null,
    ),
  isWatchedByOthers: (mediaId, viewer) =>
    presence
      .list()
      .some(
        (entry) =>
          entry.playback?.mediaId === mediaId &&
          (viewer.kind !== "account" ||
            entry.accountId !== viewer.accountId ||
            entry.profileId !== viewer.profileId),
      ),
});

const signedInSockets = createSignedInSockets();

const titleEdits = createTitleEditStore(db);

const titleListService = createTitleListService(db, {
  artworkAddressOf,
  certificationRegion: async () => (await settings.read()).certificationRegion,
});

const nfoWriter = createNfoWriter(db, undefined, (path, reason) => {
  log.warn("scanner", `could not write ${path}: ${reason}`);
});

const titleMetadataService = createTitleMetadataService({
  db,
  edits: titleEdits,
  certificationRegion: async () => (await settings.read()).certificationRegion,
  seriesShape: async (externalId, mediaId) =>
    (await catalogueProvider.describeSeries?.(
      externalId,
      undefined,
      (await seasonSourcesOfFile(db, mediaId))?.sources ?? [],
    )) ?? null,
  describeCandidate: (externalId, kind) =>
    catalogueProvider.describeTitle?.(externalId, kind) ?? Promise.resolve(null),
  forgetCatalogue: (externalId, kind) => {
    catalogueProvider.forgetAnswersAbout?.(externalId, kind);
  },
  onChanged: (mediaIds) => {
    realtime.publish("media", { event: "metadata", mediaIds }, { kind: "everyone" });
    void nfoWriter.writeFor(mediaIds);
  },
});

const onTheNetwork: {
  stop: ((done?: () => void) => void) | null;
  port: number | null;
  brand: string | null;
  isChanging: boolean;
  renamedTo: { name: string | null } | null;
} = { stop: null, port: null, brand: null, isChanging: false, renamedTo: null };

/**
 * Announces this server on the local network under its brand, saying goodbye under the name it
 * had first where it was already announced, so a renamed server is offered by its new name at once.
 * A rename that comes while the goodbye is still being said only changes the name the next
 * announcement uses, so the old one is never said goodbye to twice.
 *
 * @param port - Where the server listens.
 * @param brand - The name it was given in place of Valence, where it was given one.
 */
const announceAs = (port: number, brand: string | null): void => {
  onTheNetwork.port = port;
  onTheNetwork.brand = brand;

  if (onTheNetwork.isChanging) {
    return;
  }

  const announce = () => {
    onTheNetwork.isChanging = false;
    onTheNetwork.stop = announceOnTheNetwork(
      port,
      (message) => {
        log.warn("server", message);
      },
      undefined,
      onTheNetwork.brand,
    );
  };

  if (onTheNetwork.stop === null) {
    announce();
  } else {
    onTheNetwork.isChanging = true;
    onTheNetwork.stop(announce);
  }
};

const screenTimeStore = createDatabaseScreenTimeStore(db);
const episodesHeard = createEpisodesHeard();
let householdZone = "UTC";
const screenTimeClock = createScreenTimeClock({
  store: screenTimeStore,
  entries: () => presence.list(),
  activityOn: (entry) =>
    activityOf(entry, {
      musicOn: (clientId) => musicServices.devices.playingOn(clientId),
      listeningOn: (clientId) => bookDevices.listeningOn(clientId),
      readingOn: (clientId) => bookDevices.readingOn(clientId),
      readingAgeOf: (clientId) => bookDevices.readingAgeOf(clientId),
      episodeOf: (profileId) => episodesHeard.of(profileId),
    }),
  stop: async (activity, why) => {
    const isOwnPlayer = await stopPlayingOn(
      { playback: playbackService, music: musicServices, bookDevices },
      activity.clientId,
      activity.transcoderSessionId,
    );

    if (!isOwnPlayer && activity.kind === "video") {
      presence.stop(
        activity.clientId,
        t(
          why === "bedtime"
            ? "error.playback.itIsBedtime"
            : "error.playback.screenTimeIsUpForToday",
        ),
      );
    }
  },
  clock: (at) => {
    const local = localTime(householdZone)(new Date(at));

    return {
      day: local.day,
      weekday: local.weekday,
      minuteOfDay: local.hour * 60 + local.minute,
      secondOfMinute: new Date(at).getUTCSeconds(),
    };
  },
  isEpisode: async (mediaId) => {
    const rows = await db
      .select({ seriesId: mediaItem.seriesId, episodeNumber: mediaItem.episodeNumber })
      .from(mediaItem)
      .where(eq(mediaItem.id, mediaId))
      .limit(1);
    const row = rows[0];

    return row !== undefined && row.seriesId !== null && row.episodeNumber !== null;
  },
  ownerHasPin: async (profileId) => {
    const standing = await profileService.standingOf(profileId);
    const owner =
      standing === null
        ? undefined
        : (await profileService.list(standing.userId)).find((one) => one.isOwner);

    return owner === undefined ? false : owner.hasPin;
  },
  tell: (profileId, standing) => {
    realtime.publish("screenTime", standing, { kind: "profiles", profileIds: [profileId] });
  },
});

/**
 * Counts screen time every few seconds, one count after another so a slow one never overlaps the
 * next, reading the household's time zone afresh each time in case it was changed.
 */
const countScreenTime = (): void => {
  void (async () => {
    try {
      householdZone = await readJobsTimezone();
      await screenTimeClock.tick();
    } catch (error) {
      log.warn(
        "playback",
        `screen time could not be counted: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    setTimeout(countScreenTime, SCREEN_TIME_COUNTED_EVERY_MS).unref();
  })();
};

countScreenTime();

const app = createApp({
  stringsFolder: fileURLToPath(new URL("../../../packages/i18n/src/locales", import.meta.url)),
  serverFolders,
  callerOf,
  imports: importService,
  plugins: startPlugins,
  auth,
  settings,
  uploadSessions: createDatabaseUploadSessions(db),
  version: SERVER_VERSION,
  commit: env.VALENCE_COMMIT,
  demoAccounts: env.DEMO_ACCOUNTS,
  trustedOrigins: trustedOriginsFor({
    configured: env.TRUSTED_ORIGINS,
    port: env.PORT,
    settings,
  }),
  configuredOrigins: [...new Set([...env.TRUSTED_ORIGINS, new URL(env.BETTER_AUTH_URL).origin])],
  realtime,
  requestsHeard: {
    listen: (listener) => {
      requestsHeard.add(listener);
    },
  },
  logs: logStore,
  log,
  jobHistory,
  resourceHistory,
  streamMeter,
  presence,
  countUsers,
  setupCode: { matches: setupCode.matches, finish: setupCodeNotice.finish },
  promoteToAdmin,
  library: libraryService,
  playback: createLinkedPlayback(
    playbackService,
    linkedTitleOf,
    linkedAsker,
    (deviceId, serverId, asks) => {
      void linkSharingStore.readSharing(serverId).then((shared) => {
        if (shared === null) {
          return;
        }

        for (const ask of asks) {
          if (ask.kind === "stopped") {
            presence.stop(deviceId, ask.reason);
          } else if (shared.takesTheirControls && ask.kind === "paused") {
            presence.pause(deviceId, ask.reason);
          } else if (shared.takesTheirControls && ask.kind === "resumed") {
            presence.resume(deviceId);
          } else if (shared.takesTheirControls && ask.kind === "message") {
            presence.message(deviceId, ask.text);
          }
        }
      });
    },
    async (serverId) => {
      const shared = await linkSharingStore.readSharing(serverId);

      return shared?.playsDirect === true
        ? ((await linkStore.readServer(serverId))?.address ?? null)
        : null;
    },
    async (mediaId) => (await libraryService.getMedia(mediaId))?.audioStreams ?? [],
  ),
  maintenance,
  schedules,
  subtitles: createLinkedSubtitles(subtitleService, linkedTitleOf, linkedAsker),
  subtitleFonts: {
    list: async (mediaId) => {
      const path = await findMediaPath(mediaId);

      return path === null ? [] : transcoder.listFonts({ inputPath: path });
    },
    read: async (mediaId, name) => {
      const path = await findMediaPath(mediaId);

      return path === null ? null : transcoder.readFont({ inputPath: path, name });
    },
  },
  segments: createLinkedSegments(segmentService, linkedTitleOf, linkedAsker),
  progress: createDatabaseWatchProgressService(db),
  history: historyService,
  likeness: likenessService,
  onScreen: onScreenService,
  statistics: statisticsService,
  audit: auditService,
  backups: backupService,
  readLibraryHealth: createLibraryHealthReader(db),
  updates: updateChecker,
  webhooks: webhookSubscriptions,
  linking: {
    service: linkService,
    store: linkStore,
    sharing: linkSharingStore,
    people: linkPeople,
    address: env.BETTER_AUTH_URL,
    peers: linkPeers,
    tellChanged: tellLinkedOfChange,
    pictures: serverPictures,
    syncServer: async (id) => {
      const synced = await catalogueSync.syncServer(id);

      await tellOfLinkedArrivals();

      return synced;
    },
    isReachable: (id) => catalogueSync.isReachable(id),
    takesRequests: (id) => catalogueSync.takesRequests(id),
    ask: (serverId, route, asking) => linkedAsker.ask(serverId, route, asking),
    parties: {
      binding: partyBinding,
      hub: partyRelay,
      onAskedAlong: (serverId, ask) => tellOfBeingAskedAlong(serverId, ask),
    },
    subjectOf: createPeerSubjectReader(db),
    catalogue: createCatalogueReader(db),
    warn: (message) => {
      log.warn("server", message);
    },
  },
  queueWebhookDelivery,
  notifications,
  events,
  readPushPublicKey: async () => (await readPushKeys()).publicKey,
  pushDeliveries: phones.deliveries,
  readWakesPhones: async () => (await settings.read()).usesPushRelay,
  downloads: createLinkedDownloads(
    downloadService,
    linkedTitleOf,
    async (seriesId) => {
      const [held] = await db
        .select({ serverId: library.linkedServerId })
        .from(series)
        .innerJoin(library, eq(library.id, series.libraryId))
        .where(eq(series.id, seriesId));

      return held?.serverId ?? null;
    },
    (id) => catalogueSync.allowsDownloads(id),
  ),
  reencodes: reencodeService,
  onReencodeQueued: () => {
    void jobs.enqueue(REENCODE_JOB, {}, REENCODE_JOB);
  },
  preTranscoding: preTranscodingService,
  favourites: createDatabaseFavouriteService(db),
  liveTv,
  radio,
  podcasts,
  audiobookDiscovery,
  hiding: createDatabaseHiddenService(db),
  recentSearches: createDatabaseRecentSearchStore(db),
  homePreferences: createDatabaseHomePreferences(db),
  ratings: createDatabaseRatingService(db),
  shares: shareService,
  calendarFeeds: createDatabaseCalendarFeedService(
    db,
    sealingKeyFrom(env.BETTER_AUTH_SECRET, "valence-calendar-feeds"),
  ),
  shareSessions: createShareSessions(),
  playbackSessions: createPlaybackSessions(),
  email: emailService,
  telemetry,
  subtitleFinder: createLinkedSubtitleFinder(
    subtitleFinder,
    linkedTitleOf,
    linkedAsker,
    async (serverId) => (await linkStore.readServer(serverId))?.name ?? null,
  ),
  requestPasswordReset,
  onNamesChanged: tellRequestsWhoIsWhoLater,
  sayALinkWasWithdrawn: async ({ accountId, profileId, title, byName }) => {
    await notifyHousehold({
      store: notifications,
      event: "sharing.withdrawn",
      ...(profileId === null ? {} : { profilesOf: new Map([[accountId, [profileId]]]) }),
      title: toMessage("server.main.aLinkYouHandedOutWas"),
      body: toMessage("server.main.byNameWithdrewYourLinkToTitle", { byName, title }),
      link: null,
      vapid: await readPushKeys(),
      phones,
      only: [accountId],
      onProblem: (reason) => {
        log.error("server", `withdrawn link: ${reason}`);
      },
      announce: (userIds) => {
        realtime.publish(
          "notifications",
          { event: "sharing.withdrawn" },
          { kind: "accounts", accountIds: [...userIds] },
        );
      },
    });
  },
  profiles: profileService,
  households: householdService,
  splashscreen,
  brandLogo,
  onBrandRenamed: (name) => {
    if (onTheNetwork.port === null) {
      onTheNetwork.renamedTo = { name };
    } else {
      announceAs(onTheNetwork.port, name);
    }
  },
  unlockSecret: `${env.BETTER_AUTH_SECRET}:library-locks`,
  books: createLinkedBooks(bookService, db, linkedAsker),
  bookDetails: (ask) =>
    bookDetailsKept.keep(
      [ask.asin ?? "", ask.isHeard ? "heard" : "read", ask.author ?? "", ask.title].join("\n"),
      () => readBookDetails(ask),
    ),
  audiobookCatalogue,
  chapterTitles,
  canListenForChapters: async () => (await transcoder.capabilities()).canWriteSubtitles,
  onChaptersWanted: () => {
    void jobs.enqueue(FIND_CHAPTERS_JOB, {}, FIND_CHAPTERS_JOB);
  },
  titleList: titleListService,
  titleExclusion: createTitleExclusion(db),
  orphanedEdits: createOrphanedEdits({
    subjects: titleEdits.subjects,
    titles: titleListService.subjects,
    move: titleEdits.move,
    forget: titleEdits.forget,
  }),
  findCandidates: (asked) =>
    findCandidates(asked, {
      searchPages: (searching) =>
        catalogueProvider.searchPages?.(searching) ??
        Promise.resolve({ matches: [], hasMore: false }),
      describeTitle: (externalId, kind) =>
        catalogueProvider.describeTitle?.(externalId, kind) ?? Promise.resolve(null),
      findByImdbId: (imdbId, kind) =>
        catalogueProvider.findByImdbId?.(imdbId, kind) ?? Promise.resolve(null),
      findByTvdbId: (tvdbId, kind) =>
        catalogueProvider.findByTvdbId?.(tvdbId, kind) ?? Promise.resolve(null),
    }),
  findCataloguePeople: (name) => catalogueProvider.searchPeople?.(name) ?? Promise.resolve([]),
  titleMetadata: titleMetadataService,
  bulkTitles: createBulkTitleEditor({
    db,
    read: titleMetadataService.read,
    edit: titleMetadataService.edit,
    undo: titleMetadataService.undo,
  }),
  music: musicServices,
  collections: collectionService,
  videoDevices,
  bookDevices,
  bookStandings: createDatabaseBookStandings(db),
  streamBookFile: async (path, range) => {
    if (readLinkedAddress(path) === null) {
      return transcoder.readFile(path, range);
    }

    const headers = new Headers();

    if (range !== null) {
      headers.set("range", range);
    }

    const answered = await linkedAsker.askAt(`${path}/audio`, { headers });

    return answered?.ok === true && answered.body !== null
      ? {
          body: answered.body,
          contentType: answered.headers.get("content-type") ?? "audio/mpeg",
          status: answered.status,
          contentRange: answered.headers.get("content-range"),
          contentLength: answered.headers.get("content-length"),
        }
      : null;
  },
  promoteProfile: async ({ profileId, email, password }) => {
    const rows = await db
      .select({
        id: viewerProfile.id,
        name: viewerProfile.name,
        colour: viewerProfile.colour,
        createdAt: viewerProfile.createdAt,
      })
      .from(viewerProfile)
      .where(eq(viewerProfile.id, profileId))
      .limit(1);

    const found = rows[0];

    if (found === undefined) {
      return { kind: "missing" };
    }

    const created = await createAccount(auth, { email, password, name: found.name });

    if (created.kind === "failed") {
      log.error("auth", `a profile could not be given an account — ${created.reason}`);

      return { kind: "failed" };
    }

    if (created.kind === "taken") {
      return { kind: "taken" };
    }

    await profileService.moveTo(profileId, created.account.id);

    return {
      kind: "promoted",
      profile: ViewerProfileSchema.parse({
        id: found.id,
        name: found.name,
        colour: found.colour,
        createdAt: found.createdAt.toISOString(),
      }),
    };
  },
  listUsers: async () => {
    const rows = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        displayUsername: user.displayUsername,
        discordId: user.discordId,
        role: user.role,
        createdAt: user.createdAt,
        lastSignedInAt: accountActivity.lastSignInAt,
      })
      .from(user)
      .leftJoin(accountActivity, eq(accountActivity.userId, user.id));
    const withPasswords = new Set(
      (
        await db
          .select({ userId: account.userId })
          .from(account)
          .where(and(eq(account.providerId, "credential"), isNotNull(account.password)))
      ).map((row) => row.userId),
    );
    const withPasskeys = new Set(
      (await db.select({ userId: passkey.userId }).from(passkey)).map((row) => row.userId),
    );

    return rows.map(({ displayUsername, ...row }) => ({
      ...row,
      username: displayUsername ?? row.username,
      createdAt: row.createdAt.toISOString(),
      lastSignedInAt: row.lastSignedInAt?.toISOString() ?? null,
      canSignIn: withPasswords.has(row.id) || withPasskeys.has(row.id),
    }));
  },
  permissions,
  banAccount: async (userId, reason) => {
    const [found] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1);

    if (found === undefined) {
      return false;
    }

    await db.update(user).set({ banned: true, banReason: reason }).where(eq(user.id, userId));
    await db.delete(session).where(eq(session.userId, userId));
    await db.update(apikey).set({ enabled: false }).where(eq(apikey.referenceId, userId));
    await db.delete(calendarFeed).where(eq(calendarFeed.accountId, userId));
    await db
      .delete(pluginCredential)
      .where(
        inArray(
          pluginCredential.profileId,
          db
            .select({ id: viewerProfile.id })
            .from(viewerProfile)
            .where(eq(viewerProfile.userId, userId)),
        ),
      );

    return true;
  },
  unbanAccount: async (userId) => {
    const [found] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1);

    if (found === undefined) {
      return false;
    }

    await db.update(user).set({ banned: false, banReason: null }).where(eq(user.id, userId));

    return true;
  },
  removeAccount: async (userId) => {
    const theirs = await db
      .select({ id: viewerProfile.id })
      .from(viewerProfile)
      .where(eq(viewerProfile.userId, userId));

    await dropPrivatePlaylistsOf(
      db,
      theirs.map((one) => one.id),
    );

    const [removed] = await db.transaction(async (transaction) => {
      const found = await transaction
        .select({ id: user.id, name: user.name })
        .from(user)
        .where(eq(user.id, userId));

      await transaction.delete(user).where(eq(user.id, userId));

      return found;
    });

    if (removed === undefined) {
      return false;
    }

    running.plugins?.profilesRemoved(theirs.map((one) => one.id));

    void events.publish({
      event: "account.deleted",
      data: { accountId: removed.id, name: removed.name },
    });

    return true;
  },
  isAccountBanned: async (userId) => {
    const [found] = await db
      .select({ banned: user.banned })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    return found?.banned === true;
  },
  readBanReason: async (userId) => {
    const [found] = await db
      .select({ reason: user.banReason })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    return found?.reason ?? null;
  },
  setupLinks,
  createAccountWithoutPassword: addAccountWithoutPassword,
  chosenProfiles,
  profileLimits: createDatabaseProfileLimits(db),
  screenTime: { store: screenTimeStore, clock: screenTimeClock },
  episodesHeard,
  buckets: bucketMounts,
  discordIdOf,
  editAccount: async (userId, changes) => {
    const [found] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1);

    if (found === undefined) {
      return "missing";
    }

    const email =
      changes.email === null ? placeholderEmailOf(userId) : changes.email?.toLowerCase();

    if (email !== undefined) {
      const [taken] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, email))
        .limit(1);

      if (taken !== undefined && taken.id !== userId) {
        return "taken";
      }
    }

    if (changes.username !== undefined) {
      const [taken] = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.username, changes.username.toLowerCase()))
        .limit(1);

      if (taken !== undefined && taken.id !== userId) {
        return "usernameTaken";
      }
    }

    await db
      .update(user)
      .set({
        ...(changes.name === undefined ? {} : { name: changes.name }),
        ...(email === undefined ? {} : { email }),
        ...(changes.username === undefined
          ? {}
          : { username: changes.username.toLowerCase(), displayUsername: changes.username }),
        ...(changes.discordId === undefined ? {} : { discordId: changes.discordId }),
      })
      .where(eq(user.id, userId));

    if (changes.name !== undefined) {
      tellRequestsWhoIsWhoLater();
    }

    return "changed";
  },
  resetAccountPassword: async (userId, password) => {
    const [found] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1);

    if (found === undefined) {
      return false;
    }

    const authContext = await auth.$context;
    const hashed = await authContext.password.hash(password);
    const credential = await authContext.internalAdapter.findCredentialAccount(userId);

    if (credential === null) {
      await authContext.internalAdapter.linkAccount({
        userId,
        providerId: "credential",
        accountId: userId,
        password: hashed,
      });
    } else {
      await db
        .update(account)
        .set({ password: hashed })
        .where(and(eq(account.userId, userId), eq(account.providerId, "credential")));
    }

    await setupLinks.revoke(userId);
    await db.delete(session).where(eq(session.userId, userId));

    return true;
  },
  deviceNotes,
  askingDevices,
  endAccountSessions: async (userId) => {
    await db.delete(session).where(eq(session.userId, userId));
  },
  endAccountSession: async (userId, sessionId) => {
    await db.delete(session).where(and(eq(session.id, sessionId), eq(session.userId, userId)));
  },
  closeSignedInSockets: signedInSockets.close,
  capabilities: () => transcoder.capabilities(),
  hardware: async () => (await transcoder.hardware?.()) ?? null,
  folderReach: async (folders) => (await transcoder.reachFolders?.(folders)) ?? null,
  testHardware: async (accel) => {
    const encoder = selectEncoder(await transcoder.capabilities(), "h264", accel, 8);

    if (encoder === null || transcoder.testHardware === undefined) {
      return null;
    }

    return transcoder.testHardware({ accel: encoder.accel, encoder: encoder.encoder });
  },
  transcodeDevices: async () => (await transcoder.listDevices?.()) ?? [],
  placeDevices,
  artworkUsage: () => artworkUsage.read(),
  bookPageUsage: () => bookPageUsage.read(),
  libraryBytes: () => readLibraryBytes(),
  measureStorage: async () => {
    const [cache, artwork, bookPages, bytes] = await Promise.all([
      transcoder.measureCache(),
      artworkUsage.refresh(),
      bookPageUsage.refresh(),
      readLibraryBytes(),
    ]);

    return { cache, artwork, bookPages, libraryBytes: bytes };
  },
  monitor: async () => withValenceUse(await transcoder.readMonitor(), valenceUseNow()),
  stalledJobs: () =>
    jobHealth.stalled().map((stall) => ({ ...stall, label: labelForQueue(stall.kind) })),
  readImage: (url, width) => images.read(url, width),
  artworkNames,
  artworkAddress: env.ARTWORK_URL,
  isTranscoderReachable: () => transcoder.isReachable(),
  transcoderAddress: env.TRANSCODER_URL,
  listRunningJobs: () => jobs.listRunning(),
  jobDefinitions,
  requests,
  requestsClient,
  mediaOrigins: createDatabaseMediaOriginStore(db),
  streaming: {
    service: streamService,
    libraryId: streamedFilms.libraryId,
    isStreamed: async (mediaId) => {
      const path = await streamedFilms.pathOf(mediaId);

      return path !== null && readStreamedPath(path) !== null;
    },
  },
  cancelJob: (jobId) => jobs.cancel(jobId),
  jobPausing: {
    pause: (jobId) => jobs.pause(jobId),
    resume: (jobId) => jobs.resume(jobId),
    pauseAll: () => {
      jobs.pauseAll();
    },
    resumeAll: () => {
      jobs.resumeAll();
    },
    isPaused: (jobId) => jobs.isPaused(jobId),
  },
  controlQueue: transcoder.controlQueue,
  describeForRequest,
  describeMusicForRequest,
  describeSongForRequest: (asked) =>
    describeSongForRequest(musicWebNow, asked, async (musicBrainzId) => {
      const [keeper, key, read] = readsNow.description(musicBrainzId, "album");
      const kept = await keeper.keep(key, read);

      if (hasTrackPlaces(kept)) {
        return kept;
      }

      await keeper.refresh(key, read);

      return keeper.keep(key, read);
    }),
  describeBookForRequest: describeBook,
  describeAudiobookForRequest: describeAudiobook,
  describeBookSeriesForRequest: describeBookSeries,
  searchMusicCatalogue: (query, kind) => searchMusicCatalogue(musicWebNow, query, kind),
  missingAlbums: createMissingAlbumMatcher({
    playlists: musicServices.playlists,
    find: (songs) => findAlbumsOfSongs(musicWeb, songs),
    onDone: (viewer, playlist, tally) => {
      if (tally.found === 0) {
        return;
      }

      void (async () => {
        await notifyHousehold({
          store: notifications,
          event: "requests.albumsFound",
          title: toMessage("server.main.albumsForNameAreReadyToRequest", { name: playlist.name }),
          body: toMessage("server.main.count.foundAlbumsOfAll", {
            found: tally.found,
            count: tally.albums,
          }),
          link: `/audio?listen=playlist:${playlist.id}:request`,
          vapid: await readPushKeys(),
          phones,
          only: [viewer.accountId],
          ...(viewer.profileId === null
            ? {}
            : { profilesOf: new Map([[viewer.accountId, [viewer.profileId]]]) }),
          onProblem: (reason) => {
            log.warn("requests", `saying a playlist's albums were found: ${reason}`);
          },
          announce: (userIds) => {
            realtime.publish(
              "notifications",
              { event: "requests.albumsFound" },
              { kind: "accounts", accountIds: [...userIds] },
            );
          },
        });
      })();
    },
  }),
  discovery,
  discoveredShelves,
  trailers: createTrailerAddresses({
    ask: (youTubeId) =>
      askYtDlp(youTubeId, {
        binary: env.VALENCE_YT_DLP,
        cookies: env.VALENCE_YT_DLP_COOKIES === "" ? null : env.VALENCE_YT_DLP_COOKIES,
        runtime: process.execPath,
      }),
    measure: (url) => measurePictureFraming(url, env.VALENCE_FFMPEG),
    onProblem: (youTubeId, why) => {
      log.warn("requests", `the trailer ${youTubeId} could not be found: ${why}`);
    },
  }),
  searchCatalogue: (query, kind) => catalogueProvider.search?.(query, kind) ?? Promise.resolve([]),
  seriesOfTvdbId: (tvdbId) => catalogueProvider.seriesOfTvdbId?.(tvdbId) ?? Promise.resolve(null),
  importedAccounts: () => readImportedAccounts(db),
});

const seededRoles = await seedDefaultRoles({
  permissions,
  settings,
  accounts: async () =>
    (await db.select({ id: user.id, role: user.role }).from(user)).map((row) => ({
      id: row.id,
      role: row.role ?? null,
    })),
});

await untieRoles(permissions);

if (seededRoles.rolesCreated.length > 0) {
  log.info("server", `roles: created ${seededRoles.rolesCreated.join(", ")}`);
}

if (seededRoles.administratorsCarried > 0 || seededRoles.membersAssigned > 0) {
  log.info(
    "server",
    `roles: carried ${seededRoles.administratorsCarried.toString()} administrator(s) and gave ${seededRoles.membersAssigned.toString()} account(s) the default role`,
  );
}

const namedAccounts = await nameEveryAccount();

if (namedAccounts > 0) {
  log.info("server", `accounts: gave ${namedAccounts.toString()} account(s) a username`);
}

const seededKinds = await seedDefaultJobTriggers({ schedules, settings });

if (seededKinds.length > 0) {
  log.info("server", `schedule: default triggers set for ${seededKinds.join(", ")}`);
}

if (await untilReachable(() => transcoder.isReachable(), MEDIA_SERVICE_START_MS)) {
  void placeDevices();
} else {
  log.warn("transcoder", "the media service did not answer at start-up; jobs start without it");
}

await jobs.startWorking();

if (jobs.isEverythingPaused()) {
  await transcoder.controlQueue.pause().catch(() => undefined);
}

await running.plugins?.start();

for (const kind of await schedules.sync()) {
  const queueName = scheduleQueueNameFor(kind);

  await jobs.enqueue(queueName, {}, queueName);
  log.info("server", `schedule: running ${kind} on startup`);
}

await jobs.enqueue(REENCODE_JOB, {}, REENCODE_JOB);

await jobs.enqueueAfter(
  SEND_TELEMETRY_JOB,
  {},
  TELEMETRY_AFTER_START_SECONDS,
  `${SEND_TELEMETRY_JOB}.afterStart`,
);

const realtimeHandler = createRealtimeHandler({
  registry: realtime,
  newId: () => randomUUID(),
  now: () => Date.now(),
  party: partyBinding,
  relay: partyRelayClient,
  presence: {
    connect: (arrival) => presence.connect(arrival),
    disconnect: (clientId, socketId) => {
      presence.disconnect(clientId, socketId);
    },
    nameOf: async (accountId, profileId) => {
      const named =
        profileId === null
          ? null
          : ((await profileService.list(accountId)).find((profile) => profile.id === profileId)
              ?.name ?? null);

      if (named !== null) {
        return named;
      }

      const [account] = await db
        .select({ name: user.name })
        .from(user)
        .where(eq(user.id, accountId))
        .limit(1);

      return account?.name ?? null;
    },
    renamedDevice: async (accountId, deviceId) =>
      (await deviceNotes.renamedBy(accountId)).get(deviceId) ?? null,
    noteDevice: (sessionId, seen) => {
      void deviceNotes.note(sessionId, seen).catch((error: Error) => {
        log.warn("server", `could not note which device a session is on: ${error.message}`);
      });
    },
    noteActive: (sessionId, at) => {
      void deviceNotes.noteActive(sessionId, at).catch((error: Error) => {
        log.warn("server", `could not note when a device was last active: ${error.message}`);
      });
    },
  },
});

/**
 * Asks somebody to a watch or listening party, in whatever way they asked to be told things.
 *
 * The notification carries the same address the party's own invitation does, which holds no
 * credential of its own: being asked is not being let in, and whoever opens it still has to be
 * allowed to watch the thing.
 *
 * @param party - The party they are being asked to.
 * @param byName - Who is asking.
 * @param profileId - Which face they picked, since that is what a viewer chooses between.
 */
/**
 * Asks somebody from a linked server to a watch party here, by asking their server to tell them:
 * this server knows them only by the name their server gives them, and never reaches them itself.
 * Nobody is asked from a server whose people this server has chosen not to invite.
 *
 * @param party - The party they are being asked to.
 * @param byName - Who is asking.
 * @param member - Who they are, as the household list names somebody from a linked server.
 */
const askAlongElsewhere = async (
  party: { id: string; kind: "watch" | "listen"; mediaId: string },
  byName: string,
  member: string,
): Promise<void> => {
  const [serverId, personId] = member.slice(PEER_MEMBER.length).split("~");

  if (
    serverId === undefined ||
    personId === undefined ||
    party.kind !== "watch" ||
    (await linkSharingStore.readSharing(serverId))?.invitesTheirPeople !== true
  ) {
    return;
  }

  const pseudonym = await linkSharingStore.pseudonymOf(serverId, personId);
  const signed =
    pseudonym === null
      ? null
      : await linkService.signFor(serverId, undefined, { method: "POST", route: "/parties/asked" });

  if (signed === null || pseudonym === null) {
    return;
  }

  await linkPeers.passThrough(signed.address, signed.token, "/parties/asked", {
    method: "POST",
    headers: new Headers({ "content-type": "application/json" }),
    body: new TextEncoder().encode(
      JSON.stringify({ pseudonym, partyId: party.id, mediaId: party.mediaId, byName }),
    ).buffer,
  });
};

/**
 * Tells one of this server's people that somebody on a linked server asked them to a watch party
 * there, the way any party invitation is told, with a link that joins it through this server.
 *
 * @param serverId - The linked server holding the party.
 * @param ask - Who was asked, by their pseudonym there, to which party, of which title, by whom.
 */
const tellOfBeingAskedAlong = async (serverId: string, ask: AskedAlong): Promise<void> => {
  const server = await linkStore.readServer(serverId);

  for (const profile of await profileService.listEveryone()) {
    if ((await linkService.pseudonymFor(serverId, profile.id)) !== ask.pseudonym) {
      continue;
    }

    const accountId = await profileService.accountOf(profile.id);

    if (accountId === null || server === null) {
      return;
    }

    const mediaId = localIdOf(serverId, ask.mediaId);
    const [found] = await db
      .select({ title: mediaItem.title })
      .from(mediaItem)
      .where(eq(mediaItem.id, mediaId))
      .limit(1);
    const byName = t("common.nameFromServer", { name: ask.byName, server: server.name });

    await notifyHousehold({
      store: notifications,
      event: "party.invited",
      title: toMessage("server.parties.invite.watchTitle", { name: byName }),
      body:
        found === undefined
          ? toMessage("server.parties.invite.watching")
          : toMessage("server.parties.invite.watchingTitle", { title: found.title }),
      link: `/watch/${mediaId}?party=${encodeURIComponent(`${LINKED_PARTY}${serverId}~${ask.partyId}`)}`,
      vapid: await readPushKeys(),
      phones,
      only: [accountId],
      profilesOf: new Map([[accountId, [profile.id]]]),
      onProblem: (reason) => {
        log.error("server", `linked party invite: ${reason}`);
      },
      announce: (userIds) => {
        realtime.publish(
          "notifications",
          { event: "party.invited" },
          { kind: "accounts", accountIds: [...userIds] },
        );
      },
    });

    return;
  }
};

const askSomebodyToTheParty = async (
  party: { id: string; kind: "watch" | "listen"; mediaId: string },
  inviter: { name: string; accountId: string; profileId: string | null },
  profileId: string,
): Promise<void> => {
  const byName = inviter.name;

  const viewerOfAccount = async (
    viewingAccountId: string,
    viewingProfileId: string | null,
  ): Promise<Viewer> => ({
    kind: "account",
    accountId: viewingAccountId,
    profileId: viewingProfileId,
    isAdministrator: (await permissions.resolve(viewingAccountId)).has(ADMINISTRATOR),
  });

  const isOutOfReach = (viewer: Viewer, mediaId: string) =>
    libraryService.isOutOfReach(viewer, mediaId);

  if (
    !(await mayInviteTo(
      await viewerOfAccount(inviter.accountId, inviter.profileId),
      party.mediaId,
      isOutOfReach,
    ))
  ) {
    return;
  }

  if (profileId.startsWith(PEER_MEMBER)) {
    await askAlongElsewhere(party, byName, profileId);

    return;
  }

  const accountId = await profileService.accountOf(profileId);

  if (
    accountId === null ||
    (await profileService.standingOf(profileId))?.mayJoinParties === false
  ) {
    return;
  }

  const naming = await titleAnInvitationMayName({
    mediaId: party.mediaId,
    inviter: await viewerOfAccount(inviter.accountId, inviter.profileId),
    invitee: await viewerOfAccount(accountId, profileId),
    isOutOfReach,
    titleOf: async (mediaId) => {
      const [row] = await db
        .select({ title: mediaItem.title })
        .from(mediaItem)
        .where(eq(mediaItem.id, mediaId))
        .limit(1);

      return row?.title ?? null;
    },
  });

  if (naming.kind === "refused") {
    return;
  }

  const found = naming.title === null ? undefined : { title: naming.title };

  const isListening = party.kind === "listen";

  await notifyHousehold({
    store: notifications,
    event: "party.invited",
    title: toMessage(
      isListening ? "server.parties.invite.listenTitle" : "server.parties.invite.watchTitle",
      { name: byName },
    ),
    body:
      found === undefined
        ? toMessage(
            isListening ? "server.parties.invite.listening" : "server.parties.invite.watching",
          )
        : toMessage(
            isListening
              ? "server.parties.invite.listeningTo"
              : "server.parties.invite.watchingTitle",
            { title: found.title },
          ),
    link: isListening ? `/audio?party=${party.id}` : `/watch/${party.mediaId}?party=${party.id}`,
    vapid: await readPushKeys(),
    phones,
    only: [accountId],
    profilesOf: new Map([[accountId, [profileId]]]),
    onProblem: (reason) => {
      log.error("server", `party invite: ${reason}`);
    },
    announce: (userIds) => {
      realtime.publish(
        "notifications",
        { event: "party.invited" },
        { kind: "accounts", accountIds: [...userIds] },
      );
    },
  });
};

const transcoderIntake = createTranscoderIntake(log);

const RESOURCE_SAMPLE_INTERVAL_MS = 60_000;

let lastSampledAtMs = 0;

const receivedOverTheMinute = createRateAverage();

const sentOverTheMinute = createRateAverage();

const streamedOverTheMinute = createRateAverage();

/**
 * Records one resource sample for the load history, no more often than once a minute — the monitor
 * relay reads roughly once a second, and keeping every reading for a week would be tens of millions
 * of rows for a number nobody reads back that finely. Each sample also notes how full the libraries'
 * disk is, left empty for a minute the libraries could not be read.
 *
 * @param reading - The monitor reading the sample is drawn from.
 */
const sampleResourcesThrottled = (reading: JsonValue): void => {
  const parsed = MonitorResourceSampleSchema.safeParse(reading);

  if (!parsed.success) {
    return;
  }

  const { resources } = parsed.data;

  receivedOverTheMinute.add(resources.network?.receivedBytesPerSecond ?? null);
  sentOverTheMinute.add(resources.network?.sentBytesPerSecond ?? null);
  streamedOverTheMinute.add(resources.streamedBytesPerSecond);

  if (resources.atMs - lastSampledAtMs < RESOURCE_SAMPLE_INTERVAL_MS) {
    return;
  }

  lastSampledAtMs = resources.atMs;

  const sample = {
    id: randomUUID(),
    atMs: resources.atMs,
    systemCpuPercent: resources.systemCpuPercent,
    loadAverage: resources.loadAverage,
    systemMemoryUsedBytes: resources.systemMemoryUsedBytes,
    systemMemoryTotalBytes: resources.systemMemoryTotalBytes,
    cpuCount: resources.cpuCount,
    gpuPercent: resources.graphics?.devicePercent ?? resources.graphics?.encoderPercent ?? null,
    networkReceivedBytesPerSecond: receivedOverTheMinute.take(),
    networkSentBytesPerSecond: sentOverTheMinute.take(),
    streamedBytesPerSecond: streamedOverTheMinute.take(),
  };

  const record = async () => {
    const libraries = await libraryService.list(asTheServer).catch(() => []);
    const mediaDisk = findMediaDisk(
      libraries.map((entry) => entry.path),
      resources.disks,
    );

    await resourceHistory.record({
      ...sample,
      mediaUsedBytes: mediaDisk === null ? null : mediaDisk.totalBytes - mediaDisk.availableBytes,
      mediaTotalBytes: mediaDisk?.totalBytes ?? null,
    });
  };

  void record().catch(() => {});
};

void relayMonitor({
  open: () => transcoder.openMonitorSocket(),
  publish: (report) => {
    const reading = withValenceUse(report, valenceUseNow());

    realtime.publish("monitor", reading, { kind: "everyone" });
    transcoderIntake.take(reading);
    sampleResourcesThrottled(reading);
  },
  wait: (afterMs) => new Promise((resolve) => setTimeout(resolve, afterMs)),
  retryMs: MONITOR_RETRY_MS,
  keepGoing: () => true,
});

if (requestsClient !== null) {
  let isDownloadsHeard = false;

  realtime.onHeard("downloads", (isHeard) => {
    isDownloadsHeard = isHeard;

    void requestsClient.watchDownloads(isHeard);
  });

  void relayDownloads({
    stream: (onFrame, signal) => requestsClient.streamDownloads(onFrame, signal),
    onQueue: (queue) => {
      realtime.publish("downloads", queue, { kind: "everyone" });
    },
    onEvent: async (event) => {
      sayRequestsChanged();

      switch (event.kind) {
        case "started": {
          log.info("requests", `sent ${event.title} to ${event.clientName}`);

          void events.publish({
            event: "requests.downloadStarted",
            data: { title: event.title, client: event.clientName },
          });

          return;
        }

        case "failed": {
          log.warn(
            "requests",
            `${event.title} failed in ${event.clientName} — ${event.problem.message}`,
          );

          void events.publish({
            event: "requests.downloadFailed",
            data: {
              title: event.title,
              client: event.clientName,
              problem: event.problem.message,
            },
          });

          return;
        }

        case "sweptUp": {
          log.info(
            "requests",
            `${event.title} has seeded enough, so ${event.clientName} was told to clear it up`,
          );

          return;
        }

        case "chosen": {
          log.info("requests", `chose ${event.releaseTitle} for ${event.title}`);

          void webhookRequestFor(event.requestId)
            .then((request) =>
              events.publish({
                event: "requests.chosen",
                data: { title: event.title, release: event.releaseTitle, request },
              }),
            )
            .catch((error: Error) => {
              log.warn(
                "requests",
                `could not tell webhooks about ${event.title}: ${error.message}`,
              );
            });

          return;
        }

        case "filed": {
          log.info("requests", `filed ${event.title} into ${event.folder}`);

          void webhookRequestFor(event.requestId)
            .then((request) =>
              events.publish({
                event: "requests.filed",
                data: { title: event.title, folder: event.folder, request },
              }),
            )
            .catch((error: Error) => {
              log.warn(
                "requests",
                `could not tell webhooks about ${event.title}: ${error.message}`,
              );
            });
          await jobs.enqueue(SCAN_REQUEST_FOLDER_JOB, {
            libraryId: event.libraryId,
            folder: event.folder,
            title: event.title,
            request: {
              id: event.requestId,
              kind: event.requestKind,
              tmdbId: event.tmdbId,
              musicBrainzId: event.musicBrainzId,
            },
          });

          return;
        }

        case "imported": {
          log.info("requests", `filed ${event.title} into ${event.folder}`);

          void events.publish({
            event: "requests.filed",
            data: { title: event.title, folder: event.folder, request: null },
          });
          await jobs.enqueue(SCAN_REQUEST_FOLDER_JOB, {
            libraryId: event.libraryId,
            folder: event.folder,
            title: event.title,
            request: null,
          });

          return;
        }

        case "stuck": {
          log.warn("requests", `${event.title} is stuck — ${event.problem.message}`);
        }
      }
    },
    acknowledge: async (ids) => {
      await requestsClient.acknowledgeDownloadEvents(ids);
    },
    onConnected: () => {
      void requestsClient.watchDownloads(isDownloadsHeard);
    },
    onLost: () => undefined,
    wait: (afterMs) => new Promise((resolve) => setTimeout(resolve, afterMs)),
    retryMs: MONITOR_RETRY_MS,
    keepGoing: () => true,
  });

  void relayPluginCalls({
    stream: (onCall, signal) => requestsClient.streamPluginCalls(onCall, signal),
    answer: (call) =>
      running.plugins === null
        ? Promise.resolve({
            ok: false,
            problem: toMessage("server.service.contributionCalls.namePluginIsOffOrGone", {
              name: call.pluginId,
            }),
          })
        : answerPluginCall(call, running.plugins),
    post: async (id, answer) => {
      await requestsClient.answerPluginCall(id, answer);

      return null;
    },
    onLost: () => undefined,
    wait: (afterMs) => new Promise((resolve) => setTimeout(resolve, afterMs)),
    retryMs: MONITOR_RETRY_MS,
    keepGoing: () => true,
  });
}

const WEB_ROOT = relative(process.cwd(), fileURLToPath(new URL("../../web/dist", import.meta.url)));

const TV_ROOT = relative(
  process.cwd(),
  fileURLToPath(new URL("../../tv/web-dist", import.meta.url)),
);

const nodeWebSocket = createNodeWebSocket({ app });

/**
 * Where a connection came from as Node sees it, for the case where nothing sits in front of this
 * server to forward it on.
 *
 * Asked of the adapter rather than of a header, and guarded, because the adapter answers only while
 * it is the thing serving the request — it knows nothing about a request that reached Hono some
 * other way.
 *
 * @param context - The request.
 * @returns The address the socket came from, or null where the adapter cannot say.
 */
const socketAddressOf = (context: Context): string | null => {
  try {
    return getConnInfo(context).remote.address ?? null;
  } catch {
    return null;
  }
};

/**
 * Keeps the address a session was last seen at.
 *
 * better-auth writes it once, when somebody signs in, and never touches it again — a refresh moves
 * only the expiry. So a phone that signed in on the sofa and has spent the fortnight since on
 * cellular is still listed at the address it was at a fortnight ago, which is the one address it is
 * certainly not at now.
 *
 * A client opening its connection is the moment its network could have changed, so that is when
 * this is asked, and only a changed address is written — the ordinary case costs a comparison
 * rather than a round trip.
 *
 * @param sessionId - The session to remember it against.
 * @param remembered - The address already stored against it.
 * @param seen - Where it has just been seen, where that is known.
 */
const rememberWhereTheyAre = async (
  sessionId: string,
  remembered: string | null,
  seen: string | null,
): Promise<void> => {
  if (seen === null || seen === remembered) {
    return;
  }

  await db.update(session).set({ ipAddress: seen }).where(eq(session.id, sessionId));
};

const realtimeKeys = createBetterAuthApiKeyService(auth);

const realtimeOrigins = trustedOriginsFor({
  configured: env.TRUSTED_ORIGINS,
  port: env.PORT,
  settings,
});

app.get(
  "/api/realtime",
  nodeWebSocket.upgradeWebSocket(async (context) => {
    if (
      !isASocketFromHere({
        origin: context.req.header("origin"),
        host: context.req.header("host"),
        forwardedHost: context.req.header("x-forwarded-host"),
        trusted: await realtimeOrigins(),
      })
    ) {
      return {};
    }

    const signedIn = await readSessionOnce(auth, context.req.raw.headers);
    const account = signedIn?.user ?? null;
    const who =
      account === null
        ? await guestAtTheDoor(getCookie(context, SHARE_COOKIE), shareService)
        : null;

    if (account === null && who === null) {
      return {};
    }

    const accountId = account?.id ?? null;
    const acting =
      account === null
        ? null
        : await readActing(
            { auth, profiles: profileService, chosen: chosenProfiles },
            context.req.raw.headers,
          );

    if (
      signedIn !== null &&
      (await isANarrowedKey(acting?.isViaKey === true, () =>
        realtimeKeys.restrictionFor(context.req.raw.headers, signedIn.session.id),
      ))
    ) {
      return {};
    }

    const actingProfileId = acting?.profile?.id ?? null;
    const address = callerOf(context);

    if (signedIn !== null) {
      void rememberWhereTheyAre(signedIn.session.id, signedIn.session.ipAddress ?? null, address);
    }
    let session: RealtimeSession | null = null;
    let heartbeat: ReturnType<typeof setInterval> | null = null;
    let letGo: (() => void) | null = null;

    return {
      onOpen: (_event, socket) => {
        session = realtimeHandler.open(
          {
            accountId,
            profileId: actingProfileId,
            guestOf: who?.guestOf ?? null,
            viaShare: who?.shareId ?? null,
            address,
            sessionId: signedIn?.session.id ?? null,
            userAgent: context.req.header("user-agent") ?? null,
            brands: brandsOf(context.req.header("sec-ch-ua")),
          },
          {
            send: (raw) => {
              socket.send(raw);
            },
          },
        );

        let beats = 0;

        heartbeat = setInterval(() => {
          if (session?.ping() === false) {
            socket.close();

            return;
          }

          beats += 1;

          if (accountId !== null && beats % 3 === 0) {
            void isStillSignedIn(auth, context.req.raw.headers, accountId).then((still) => {
              if (!still) {
                socket.close();
              }
            });
          }
        }, REALTIME_HEARTBEAT_MS);

        if (signedIn !== null && accountId !== null) {
          letGo = signedInSockets.hold({ sessionId: signedIn.session.id, accountId }, () => {
            socket.close();
          });
        }
      },

      onMessage: (event: { data: string | ArrayBuffer | Uint8Array }) => {
        if (typeof event.data === "string") {
          void session?.receive(event.data).catch((error: Error) => {
            log.warn("server", `could not act on a message from a client: ${error.message}`);
          });
        }
      },

      onClose: () => {
        if (heartbeat !== null) {
          clearInterval(heartbeat);
        }

        letGo?.();
        session?.close();
      },
    };
  }),
);

refuseUnknownAddresses(app);

app.use("*", offerTheIphoneApp(env.IOS_APP_STORE_ID));

app.use("*", serveTheTvLayout(TV_ROOT));

app.use("/*", keepForAsLongAsItShould(serveStatic({ root: WEB_ROOT, precompressed: true })));

app.get("*", async (context, next) =>
  isAppAddress(context.req.path)
    ? keepForAsLongAsItShould(serveStatic({ path: `${WEB_ROOT}/index.html` }))(context, next)
    : next(),
);

watchForStalls({
  whatRuns: () => {
    const named = [...jobs.listRunning().map(nameOfJob), ...jobsStartedSinceLooked];

    jobsStartedSinceLooked.clear();

    return named;
  },
  onStall: (stalledMs, ran) => {
    log.warn(
      "server",
      `The server answered nothing for ${(stalledMs / 1000).toFixed(1)} s, ${
        ran.length === 0
          ? "while no job ran, so a request most likely held it up"
          : `while ${ran.join(", ")} ran`
      }`,
    );
  },
});

const serving = {
  fetch: app.fetch,
  port: env.PORT,
  serverOptions: { keepAliveTimeout: KEEPS_IDLE_CONNECTIONS_MS },
};

await setupCodeNotice.prepare();

const server = serve(serving, (info) => {
  const origin = `http://localhost:${info.port.toString()}`;

  log.info("server", `Valence listening on ${origin}`);

  if (persisted.setupCompletedAt === null) {
    log.info("server", `First-run setup at ${origin}`);
  }

  void setupCodeNotice.start();

  log.info("server", `API description at ${origin}/api/openapi.json`);
  log.info("server", `Media service dialled at ${env.TRANSCODER_URL}`);

  if (env.ANNOUNCE_ON_NETWORK) {
    void settings
      .read()
      .then(({ brand }) => brand.name)
      .catch((error: Error) => {
        log.warn(
          "server",
          `The brand could not be read for the network announcement, so it says Valence: ${String(error)}`,
        );

        return null;
      })
      .then((brand) => {
        announceAs(
          info.port,
          onTheNetwork.renamedTo === null ? brand : onTheNetwork.renamedTo.name,
        );
        log.info("server", "Announced on the local network, for clients there to find");
      });
  }
});

finishBeforeExit(async () => {
  await Promise.all([
    jobs.stop(),
    new Promise<void>((resolve) => {
      if (onTheNetwork.stop === null) {
        resolve();
      } else {
        onTheNetwork.stop(resolve);
      }
    }),
  ]);
});

nodeWebSocket.injectWebSocket(server);
