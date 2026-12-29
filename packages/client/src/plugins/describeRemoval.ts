import { formatBytes } from '@ValenceCore/functions/formatBytes';
import type { PluginRemoval } from '@ValenceContracts/schemas/Plugin';
import { t } from '@ValenceI18n/t';

/**
 * Says, a line each, what removing a plugin takes with it, leaving out anything it never had.
 *
 * @param removal - What goes with it.
 * @returns The lines, most important first; empty when it kept and added nothing.
 */
const describeRemoval = (removal: PluginRemoval): string[] => [
  ...(removal.bytesKept > 0
    ? [
        t('client.plugins.describeRemoval.bytesKeptItKeptIsDeleted', {
          bytesKept: formatBytes(removal.bytesKept),
        }),
      ]
    : []),
  ...removal.accounts.map((account) =>
    t(
      account.isRevoked
        ? 'client.plugins.describeRemoval.accountsForgottenAndRevoked'
        : 'client.plugins.describeRemoval.accountsForgotten',
      { provider: account.provider, count: account.connected },
    ),
  ),
  ...(removal.people > 0 && removal.accounts.length === 0
    ? [t('client.plugins.describeRemoval.peopleLoseWhatTheyHad', { count: removal.people })]
    : []),
  ...(removal.nodes > 0
    ? [t('client.plugins.describeRemoval.rolesLoseThePermissions', { count: removal.nodes })]
    : []),
  ...(removal.webhooks > 0
    ? [
        t('client.plugins.describeRemoval.itsWebhookAddressesStopWorkingA', {
          count: removal.webhooks,
        }),
      ]
    : []),
  ...(removal.appPasswords > 0
    ? [t('client.plugins.describeRemoval.appPasswordsStopWorking', { count: removal.appPasswords })]
    : []),
  ...(removal.themes > 0
    ? [t('client.plugins.describeRemoval.anyoneUsingItsThemesGoesBack', { count: removal.themes })]
    : []),
  ...(removal.keepsEarlierVersion
    ? [t('client.plugins.describeRemoval.theEarlierVersionKeptForRolling')]
    : []),
];

export { describeRemoval };
