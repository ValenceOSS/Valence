import type { Permission } from '@ValenceContracts/schemas/Permission';
import { t } from '@ValenceI18n/t';

type PermissionGroup = {
  id: string;
  label: string;
  isAdmin: boolean;
  permissions: Permission[];
};

const GROUP_OF: Partial<Record<Permission, string>> = {
  'download.media': 'watching',
  'media.subtitles': 'watching',
  'sources.play': 'watching',
  'account.keys': 'own',
  'requests.approve': 'requestsAdmin',
  'requests.manage': 'requestsAdmin',
  'sharing.manage': 'sharingAdmin',
};

const ADMIN_GROUPS: ReadonlySet<string> = new Set([
  'requestsAdmin',
  'sharingAdmin',
  'streaming',
  'media',
  'library',
  'jobs',
  'account',
  'server',
]);

const GROUP_LABELS: Record<string, string> = {
  administrator: t('common.everything'),
  library: t('common.libraries'),
  jobs: t('common.jobs'),
  media: t('common.media'),
  sharing: t('client.admin.groupPermissions.sharing'),
  streaming: t('client.admin.groupPermissions.streaming'),
  requests: t('common.requests'),
  requestsAdmin: t('common.requests'),
  sharingAdmin: t('client.admin.groupPermissions.sharing'),
  account: t('common.accounts'),
  own: t('client.admin.groupPermissions.theirOwnAccount'),
  watching: t('common.watching'),
  server: t('common.server'),
};

/**
 * Arranges the permission catalogue the way somebody choosing from it reads it — by the thing being
 * permitted rather than in the order the server happens to list them, so that everything about
 * libraries sits together, and what is about running the server is told apart from what is about
 * watching on it.
 *
 * @param permissions The catalogue, as the server gave it.
 */
const groupPermissions = (permissions: readonly Permission[]): PermissionGroup[] => {
  const groups: PermissionGroup[] = [];

  for (const permission of permissions) {
    const id = GROUP_OF[permission] ?? permission.split('.')[0] ?? permission;
    const existing = groups.find((group) => group.id === id);

    if (existing === undefined) {
      groups.push({
        id,
        label: GROUP_LABELS[id] ?? id,
        isAdmin: ADMIN_GROUPS.has(id),
        permissions: [permission],
      });
    } else {
      existing.permissions.push(permission);
    }
  }

  return groups;
};

export { groupPermissions };
