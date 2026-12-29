import type { Permission } from '@ValenceSDK/manifest/PermissionSchema';
import { t } from '@ValenceI18n/t';

/**
 * What a permission lets a plugin do, in words an administrator deciding whether to install it can
 * weigh, rather than the name it has in a manifest.
 *
 * @param permission - The permission.
 * @returns A short title and a sentence of detail.
 */
const describePermission = (permission: Permission): { title: string; detail: string } => {
  switch (permission.kind) {
    case 'network':
      return {
        title: t('client.plugins.describePermission.talkToOtherWebsites'),
        detail: t('client.plugins.describePermission.onlyValueOverHTTPSAndNever', {
          value: permission.hosts.join(', '),
        }),
      };
    case 'links':
      return {
        title: t('client.plugins.describePermission.downloadFilesFromOtherWebsites'),
        detail: t('client.plugins.describePermission.onlyValueOverHTTPSThisServerDownloads', {
          value: permission.hosts.join(', '),
        }),
      };
    case 'local':
      return {
        title: t('client.plugins.describePermission.reachAServiceOnYourNetwork'),
        detail: t('client.plugins.describePermission.onlyTheAddressYouGiveIt'),
      };
    case 'library':
      return permission.access === 'everything'
        ? {
            title: t('client.plugins.describePermission.readEveryLibrary'),
            detail: t('client.plugins.describePermission.seeEverythingInEveryLibraryIncluding'),
          }
        : {
            title: t('client.plugins.describePermission.readYourLibrary'),
            detail: t('client.plugins.describePermission.seeWhichTitlesEpisodesAndMusic'),
          };
    case 'viewing':
      if (permission.household === true) {
        return permission.access === 'write'
          ? {
              title: t('client.plugins.describePermission.changeWhatEverybodyHasWatched'),
              detail: t('client.plugins.describePermission.hearWhenAnybodyWatchesAndChange'),
            }
          : {
              title: t('client.plugins.describePermission.seeWhatEverybodyWatches'),
              detail: t('client.plugins.describePermission.hearWhenAnybodyWatchesAndRead'),
            };
      }

      return permission.access === 'write'
        ? {
            title: t('client.plugins.describePermission.changeWhatPeopleHaveWatched'),
            detail: t('client.plugins.describePermission.readAndChangeWhatSomebodyHas'),
          }
        : {
            title: t('client.plugins.describePermission.seeWhatPeopleHaveWatched'),
            detail: t('client.plugins.describePermission.readWhatSomebodyHasWatchedFor'),
          };
    case 'requests':
      return {
        title: t('client.plugins.describePermission.askForNewTitles'),
        detail: t('client.plugins.describePermission.makeRequestsOnSomebodysBehalfWith'),
      };
    case 'playlists':
      return permission.access === 'write'
        ? {
            title: t('client.plugins.describePermission.makeAndChangePlaylists'),
            detail: t('client.plugins.describePermission.createPlaylistsAndAddSongsTo'),
          }
        : {
            title: t('client.plugins.describePermission.seePlaylists'),
            detail: t('client.plugins.describePermission.readThePlaylistsOfPeopleWho'),
          };
    case 'storage':
      return {
        title: t('client.plugins.describePermission.keepItsOwnNotes'),
        detail: t('client.plugins.describePermission.storeUpToValueMBOf', {
          value: Math.ceil(permission.quotaBytes / 1_000_000).toString(),
        }),
      };
    case 'accounts':
      return {
        title: t('client.plugins.describePermission.connectToOtherAccounts'),
        detail: t('client.plugins.describePermission.letPeopleSignInToValue', {
          value: permission.providers.map((provider) => provider.name).join(' and '),
        }),
      };
    case 'notifications':
      return {
        title: t('client.plugins.describePermission.sendNotifications'),
        detail: t('client.plugins.describePermission.tellPeopleThingsInValencesOwn'),
      };
    case 'emits':
      return {
        title: t('client.plugins.describePermission.tellYourWebhooksThings'),
        detail: t('client.plugins.describePermission.sendTheEventsItListsTo'),
      };
    case 'webhooks':
      return {
        title: t('client.plugins.describePermission.receiveWebhooks'),
        detail: t('client.plugins.describePermission.letOutsideServicesSendItMessages'),
      };
    case 'routes':
      return permission.public
        ? {
            title: t('client.plugins.describePermission.answerAnybodyOutsideValence'),
            detail: t('client.plugins.describePermission.giveAnAddressAnybodyCanReach'),
          }
        : {
            title: t('client.plugins.describePermission.answerAppsOutsideValence'),
            detail: t('client.plugins.describePermission.giveAppsAnAddressOnThisServer'),
          };
  }
};

export { describePermission };
