import { describeJobKind } from '@ValenceClient/admin/describeJobKind';
import { describePermission } from '@ValenceClient/admin/describePermission';
import { describeWords } from '@ValenceClient/admin/describeWords';
import { PermissionSchema } from '@ValenceContracts/schemas/Permission';
import type { AuditEntry } from '@ValenceContracts/schemas/Audit';
import { t } from '@ValenceI18n/t';

const NAMED_SETTINGS: Readonly<Record<string, string>> = {
  catalogueApiKey: t('screens.adminArea.settingsPanel.catalogueKey'),
  audioDbKey: t('screens.adminArea.settingsPanel.theAudioDBKey'),
  omdbKey: t('screens.adminArea.settingsPanel.oMDbKey'),
  fanartKey: t('screens.adminArea.onlineServicesCard.fanartTv'),
  klipyKey: t('screens.adminArea.onlineServicesCard.klipy'),
  hardwareAccel: t('screens.adminArea.settingsPanel.hardwareAcceleration'),
  spreadAcrossDevices: t('screens.adminArea.devicePlacement.useMoreThanOne'),
  hardwareDevices: t('screens.adminArea.graphicsDevices'),
  whenDevicesFull: t('screens.adminArea.devicePlacement.whenEveryDeviceIsFull'),
  previewQuality: t('screens.adminArea.settingsPanel.previewQuality'),
  usesKeyframeThumbnails: t('screens.adminArea.settingsPanel.fastThumbnails'),
  certificationRegion: t('screens.adminArea.settingsPanel.ageCertificates'),
  showsProfilesBeforeSignIn: t('screens.adminArea.settingsPanel.showWhoLivesHere'),
  allowedApps: t('screens.adminArea.settingsPanel.appsThatCanSignIn'),
  fetchesCatalogueTrailers: t('screens.adminArea.settingsPanel.fetchTrailersFromTheCatalogue'),
  playsCatalogueTrailers: t('screens.adminArea.settingsPanel.playTrailersBehindTitlesToRequest'),
  usesShortSegments: t('screens.adminArea.settingsPanel.shortSegments'),
  playsEpisodesGapless: t('screens.adminArea.settingsPanel.gaplessEpisodes'),
  fetchesMusicDetails: t('screens.adminArea.settingsPanel.fetchMusicDetailsFromTheWeb'),
  findsFaces: t('screens.adminArea.onScreenCard.findTheCast'),
  findsSongs: t('screens.adminArea.onScreenCard.findSongs'),
  controlsConnectedApps: t('screens.adminArea.arrAppsPanel.connectedApps'),
  roundness: t('screens.adminArea.settingsPanel.roundness'),
  language: t('screens.adminArea.settingsPanel.serverLanguage'),
  hiddenAlerts: t('screens.adminArea.adminSections.alerts'),
  keepsDownloadsForDays: t('screens.adminArea.settingsPanel.preparedDownloads'),
  wayInMessage: t('screens.adminArea.wayInMessageRow.messageOnTheWayIn'),
  telemetryEnabled: t('common.shareAnonymousUsageStatistics'),
  usesPushRelay: t('screens.adminArea.phoneNotificationsRow.phoneNotifications'),
  telemetryInstallId: t('screens.adminArea.telemetryPreviewDialog.installId'),
  email: t('common.email'),
  subtitles: t('common.subtitles'),
  preTranscoding: t('common.preTranscoding'),
  brand: t('screens.adminArea.brandCard.yourOwnBrand'),
  logo: t('screens.adminArea.artworkPicker.logo'),
  announcement: t('screens.announcementBanner.announcement'),
  splashscreen: t('screens.adminArea.settingsPanel.pictureBehindTheWayIn'),
  chapters: t('screens.adminArea.chapterTitles.chapterTitles'),
  preRoll: t('screens.adminArea.preRollCard.preRoll'),
  storage: t('screens.adminArea.storage'),
};

const NAMED_FIELDS: Readonly<Record<string, string>> = {
  name: t('common.name'),
  username: t('common.username'),
  email: t('common.email'),
  discordId: t('screens.adminArea.webhookFields.discord'),
  libraries: t('common.libraries'),
};

const NAMED_ARTWORK: Readonly<Record<string, string>> = {
  poster: t('screens.adminArea.artworkPicker.poster'),
  backdrop: t('screens.adminArea.artworkPicker.backdrop'),
  logo: t('screens.adminArea.artworkPicker.logo'),
};

const WAYS_IN: Readonly<Record<string, string>> = {
  password: t('screens.admin.describeAuditDetail.withAPassword'),
  passkey: t('screens.admin.describeAuditDetail.withAPasskey'),
  twoFactor: t('screens.admin.describeAuditDetail.withATwoFactorCode'),
  deviceCode: t('screens.admin.describeAuditDetail.withACodeFromAnotherDevice'),
  link: t('screens.admin.describeAuditDetail.withASignInLink'),
};

const LISTED = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });

/**
 * Names each of a list of things an entry changed, by the names the admin area gives them.
 *
 * @param listed - The things, as the server wrote them.
 * @param names - What each is called, where it has a name.
 * @returns Their names, as one list.
 */
const namesOf = (listed: string, names: Readonly<Record<string, string>>): string =>
  LISTED.format(
    listed
      .split(',')
      .map((one) => one.trim())
      .filter((one) => one !== '')
      .map((one) => names[one] ?? describeWords(one)),
  );

/**
 * Says what a permission set for one account now does.
 *
 * @param permission - The permission, as the server wrote it.
 * @param effect - Whether it was allowed, taken away or handed back to the account's roles.
 * @returns What happened to it.
 */
const describeOverride = (permission: string, effect: string | undefined): string => {
  const known = PermissionSchema.safeParse(permission);
  const named = known.success ? describePermission(known.data) : describeWords(permission);

  if (effect === 'allow') {
    return t('screens.admin.describeAuditDetail.permissionAllowed', { permission: named });
  }

  return effect === 'deny'
    ? t('screens.admin.describeAuditDetail.permissionRefused', { permission: named })
    : t('screens.admin.describeAuditDetail.permissionFromRoles', { permission: named });
};

/**
 * Puts what an audit entry kept about a change into the few short things the log shows under it:
 * where a title is and which episode, how somebody signed in, which settings moved, why a request
 * was refused. Anything the log does not know how to say is left out rather than shown as a code.
 *
 * @param entry - The entry.
 * @param jobLabels - What the server calls each kind of job, for an entry about one.
 * @returns What to show, in order.
 */
const describeAuditDetail = (
  entry: AuditEntry,
  jobLabels: ReadonlyMap<string, string> = new Map(),
): string[] => {
  const detail = entry.detail ?? {};
  const said: string[] = [];
  const files = Number(detail['files']);
  const attempts = Number(detail['attempts']);

  if (detail['method'] !== undefined && WAYS_IN[detail['method']] !== undefined) {
    said.push(WAYS_IN[detail['method']] ?? '');
  }

  if (Number.isInteger(attempts) && attempts > 1) {
    said.push(t('screens.admin.describeAuditDetail.attempts', { count: attempts }));
  }

  if (detail['job'] !== undefined) {
    said.push(describeJobKind(detail['job'], jobLabels));
  }

  if (detail['episodeTitle'] !== undefined) {
    said.push(
      t('screens.admin.describeAuditDetail.calledTitle', { title: detail['episodeTitle'] }),
    );
  }

  if (detail['season'] !== undefined && detail['episode'] !== undefined) {
    said.push(
      t('screens.admin.describeAuditDetail.seasonAndEpisode', {
        season: detail['season'],
        episode: detail['episode'],
      }),
    );
  } else if (detail['season'] !== undefined) {
    said.push(t('common.seasonSeasonNumber', { seasonNumber: detail['season'] }));
  }

  if (detail['year'] !== undefined) {
    said.push(t('screens.admin.describeAuditDetail.fromYear', { year: detail['year'] }));
  }

  if (detail['version'] !== undefined) {
    said.push(
      entry.action.startsWith('plugin.')
        ? detail['version']
        : t('screens.admin.describeAuditDetail.versionVersion', { version: detail['version'] }),
    );
  }

  if (entry.action.startsWith('media.artwork') && detail['kind'] !== undefined) {
    said.push(NAMED_ARTWORK[detail['kind']] ?? describeWords(detail['kind']));
  }

  if (detail['catalogueId'] !== undefined) {
    said.push(
      t('screens.admin.describeAuditDetail.nowCatalogueEntry', { id: detail['catalogueId'] }),
    );
  }

  if (detail['to'] !== undefined) {
    said.push(
      entry.action === 'media.moved'
        ? t('screens.admin.describeAuditDetail.toLibrary', { library: detail['to'] })
        : detail['to'],
    );
  }

  if (detail['path'] !== undefined) {
    said.push(detail['path']);
  }

  if (detail['library'] !== undefined && detail['library'] !== '') {
    said.push(t('screens.admin.describeAuditDetail.inLibrary', { library: detail['library'] }));
  }

  if (detail['account'] !== undefined) {
    said.push(
      t('screens.admin.describeAuditDetail.onTheAccountOfName', { name: detail['account'] }),
    );
  }

  if (detail['settings'] !== undefined) {
    said.push(namesOf(detail['settings'], NAMED_SETTINGS));
  }

  if (detail['fields'] !== undefined) {
    said.push(namesOf(detail['fields'], NAMED_FIELDS));
  }

  if (detail['permission'] !== undefined) {
    said.push(describeOverride(detail['permission'], detail['effect']));
  }

  if (detail['enabled'] !== undefined) {
    said.push(
      detail['enabled'] === 'true'
        ? t('screens.admin.describeAuditDetail.keyTurnedOn')
        : t('screens.admin.describeAuditDetail.keyTurnedOff'),
    );
  }

  if (detail['host'] !== undefined && detail['host'] !== '') {
    said.push(t('screens.admin.describeAuditDetail.sendsToHost', { host: detail['host'] }));
  }

  if (detail['watcher'] !== undefined) {
    said.push(t('screens.admin.describeAuditDetail.watchedByName', { name: detail['watcher'] }));
  }

  if (detail['device'] !== undefined) {
    said.push(t('screens.admin.describeAuditDetail.onDevice', { device: detail['device'] }));
  }

  if (detail['force'] === 'true') {
    said.push(t('screens.admin.describeAuditDetail.everyFileReadAgain'));
  }

  if (detail['files'] === 'deleted') {
    said.push(t('screens.admin.describeAuditDetail.filesDeletedToo'));
  } else if (Number.isInteger(files) && files > 0) {
    said.push(t('common.count.files', { count: files }));
  }

  if (detail['reason'] !== undefined && detail['reason'] !== '') {
    said.push(t('screens.admin.describeAuditDetail.becauseReason', { reason: detail['reason'] }));
  }

  return said.filter((one) => one !== '');
};

export { describeAuditDetail };
