import type { Permission } from '@ValenceContracts/schemas/Permission';
import { t } from '@ValenceI18n/t';

type DefaultRole = {
  name: string;
  position: number;
  description: string;
  color: string;
  permissions: readonly Permission[];
};

const DEFAULT_ROLES: readonly DefaultRole[] = [
  {
    name: t('common.administrator'),
    position: 300,
    description: t('core.defaultRoles.runsTheServerEverythingIncludingAnything'),
    color: '#ED4245',
    permissions: ['administrator'],
  },
  {
    name: t('core.defaultRoles.manager'),
    position: 200,
    description: t('core.defaultRoles.looksAfterTheLibrariesAndWhat'),
    color: '#5865F2',
    permissions: [
      'library.edit',
      'jobs.run',
      'media.override',
      'media.subtitles',
      'streaming.view',
      'streaming.control',
      'sharing.link',
      'sharing.party',
      'sharing.manage',
      'download.media',
      'requests.ask',
      'requests.askMusic',
      'requests.autoApprove',
      'requests.viewAll',
      'requests.approve',
      'sources.play',
      'account.keys',
      'server.monitor',
    ],
  },
  {
    name: t('core.defaultRoles.member'),
    position: 100,
    description: t('core.defaultRoles.watchesSharesAndDownloadsWhatEverybody'),
    color: '#99AAB5',
    permissions: [
      'sharing.link',
      'sharing.party',
      'download.media',
      'media.subtitles',
      'requests.ask',
      'requests.askMusic',
      'requests.viewAll',
      'sources.play',
    ],
  },
  {
    name: t('core.defaultRoles.restricted'),
    position: 0,
    description: t('core.defaultRoles.watchesAndNothingElseForAn'),
    color: '#747F8D',
    permissions: [],
  },
];

const ADMINISTRATOR_ROLE_NAME = t('common.administrator');

const DEFAULT_ROLE_NAME = t('core.defaultRoles.member');

export { ADMINISTRATOR_ROLE_NAME, DEFAULT_ROLES, DEFAULT_ROLE_NAME };
