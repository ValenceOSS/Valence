import type { Permission } from '@ValenceContracts/schemas/Permission';
import { t } from '@ValenceI18n/t';

const LABELS: Record<Permission, string> = {
  administrator: t('common.everything'),
  'library.edit': t('client.admin.describePermission.manageLibraries'),
  'library.delete': t('client.admin.describePermission.deleteLibraries'),
  'jobs.run': t('client.admin.describePermission.runAndScheduleJobs'),
  'jobs.runDestructive': t('common.resetAndRebuild'),
  'media.override': t('client.admin.describePermission.editTitles'),
  'media.delete': t('client.admin.describePermission.deleteFiles'),
  'media.reencode': t('common.reEncodeMedia'),
  'media.subtitles': t('screens.findSubtitlesDialog.findSubtitles'),
  'sharing.link': t('client.admin.describePermission.createShareLinks'),
  'sharing.party': t('client.admin.describePermission.startWatchParties'),
  'sharing.manage': t('client.admin.describePermission.manageShareLinks'),
  'streaming.view': t('client.admin.describePermission.seeWhoIsWatching'),
  'streaming.control': t('client.admin.describePermission.controlOtherPeoplesStreams'),
  'download.media': t('client.admin.describePermission.downloadMedia'),
  'requests.ask': t('client.admin.describePermission.requestFilmsAndSeries'),
  'requests.askMusic': t('client.admin.describePermission.requestMusic'),
  'requests.autoApprove': t('client.admin.describePermission.skipApproval'),
  'requests.viewAll': t('client.admin.describePermission.seeEveryonesRequests'),
  'requests.approve': t('client.admin.describePermission.approveRequests'),
  'requests.manage': t('client.admin.describePermission.setUpRequests'),
  'sources.play': t('client.admin.describePermission.watchFilmsNotOnTheServer'),
  'account.keys': t('client.admin.describePermission.holdAPIKeysForUseOutside'),
  'account.invite': t('common.partyPanel.askAlong'),
  'account.manage': t('client.admin.describePermission.manageAccounts'),
  'account.roles': t('client.admin.describePermission.manageRoles'),
  'server.settings': t('client.admin.describePermission.changeServerSettings'),
  'server.backup': t('client.admin.describePermission.backUpAndRestore'),
  'server.monitor': t('client.admin.describePermission.seeServerStatusAndLogs'),
  'server.plugins': t('client.admin.describePermission.managePlugins'),
  'server.links': t('client.admin.describePermission.linkServers'),
};

/**
 * Names a permission in words rather than in the identifier it is stored as, so that a role editor
 * reads as sentences about what somebody may do.
 *
 * @param permission The permission as the server names it.
 */
const describePermission = (permission: Permission): string => LABELS[permission];

export { describePermission };
