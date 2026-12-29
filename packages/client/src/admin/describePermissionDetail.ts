import type { Permission } from '@ValenceContracts/schemas/Permission';
import { t } from '@ValenceI18n/t';

const DETAILS: Record<Permission, string> = {
  administrator: t('client.admin.describePermissionDetail.everyPermissionIncludingOnesAddedIn'),
  'library.edit': t('client.admin.describePermissionDetail.addLibrariesAndChangeTheirSettings'),
  'library.delete': t('client.admin.describePermissionDetail.deleteALibraryAndEverythingScanned'),
  'jobs.run': t('client.admin.describePermissionDetail.startJobsSuchAsScansBy'),
  'jobs.runDestructive': t('client.admin.describePermissionDetail.runAResetOrAFull'),
  'media.override': t('client.admin.describePermissionDetail.fixWrongMatchesEditMetadataChoose'),
  'media.delete': t('client.admin.describePermissionDetail.deleteMediaFilesFromDiskNot'),
  'media.reencode': t('client.admin.describePermissionDetail.reEncodeMediaAtAChosenQuality'),
  'media.subtitles': t('client.admin.describePermissionDetail.searchForAndDownloadSubtitlesWhile'),
  'sharing.link': t('client.admin.describePermissionDetail.letSomeoneOutsideTheServerWatch'),
  'sharing.party': t('client.admin.describePermissionDetail.playOneStreamToEveryoneWho'),
  'sharing.manage': t('client.admin.describePermissionDetail.seeAndRevokeAnyonesShareLinks'),
  'streaming.view': t('client.admin.describePermissionDetail.seeWhoIsWatchingRightNow'),
  'streaming.control': t('client.admin.describePermissionDetail.pauseOrStopSomeoneElsesStream'),
  'download.media': t('client.admin.describePermissionDetail.saveACopyOfMediaTo'),
  'requests.ask': t('client.admin.describePermissionDetail.askForAFilmOrSeries'),
  'requests.askMusic': t('client.admin.describePermissionDetail.askForAnArtistOrAlbum'),
  'requests.autoApprove': t(
    'client.admin.describePermissionDetail.theirRequestsDownloadStraightAwayWithout',
  ),
  'requests.viewAll': t('client.admin.describePermissionDetail.seeEveryonesRequestsAndHowEach'),
  'requests.approve': t('client.admin.describePermissionDetail.approveOrTurnDownWhatOther'),
  'requests.manage': t('client.admin.describePermissionDetail.setUpIndexersDownloadClientsAnd'),
  'sources.play': t('client.admin.describePermissionDetail.playAFilmStraightAwayFromAPlugin'),
  'account.keys': t('client.admin.describePermissionDetail.createAPIKeysForScriptsAnd'),
  'account.invite': t('client.admin.describePermissionDetail.inviteSomeoneNewToMakeAn'),
  'account.manage': t('client.admin.describePermissionDetail.renameSuspendBanOrRemoveAccounts'),
  'account.roles': t('client.admin.describePermissionDetail.createRolesAndChooseWhichPermissions'),
  'server.settings': t(
    'client.admin.describePermissionDetail.changeServerWideSettingsSuchAsHardware',
  ),
  'server.backup': t('client.admin.describePermissionDetail.startABackupOfTheServer'),
  'server.monitor': t('client.admin.describePermissionDetail.seeCPUMemoryAndTranscodesAnd'),
  'server.plugins': t('client.admin.describePermissionDetail.installSetUpAndRemovePlugins'),
  'server.links': t('client.admin.describePermissionDetail.linkThisServerWithOtherValence'),
};

/**
 * Says what a permission actually lets somebody do, in a sentence rather than the phrase
 * {@link describePermission} gives — for the moment somebody is deciding whether to grant it, not
 * skimming a list of what a role already holds.
 *
 * @param permission The permission as the server names it.
 */
const describePermissionDetail = (permission: Permission): string => DETAILS[permission];

export { describePermissionDetail };
