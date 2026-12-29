import {
  ShieldCheck as ShieldCheckIcon,
  TriangleAlert as TriangleAlertIcon,
} from '@keyline-icons/react/fill';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Section } from '@ValenceLabs/core/components/Section/Section';
import { PluginPermissionList } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/InstallReviewDialog/components/PluginPermissionList/PluginPermissionList';
import { TrustBadge } from '@ValenceScreens/components/AdminArea/components/PluginsPanel/components/TrustBadge/TrustBadge';
import { say } from '@ValenceI18n/say';
import type { InstallReviewProps } from './InstallReview.types';

/**
 * The last look before a plugin is installed: who made it, who vouches for it, what it may do, and
 * the buttons that install it or think again.
 *
 * @param preview - What the server fetched and checked.
 * @param isUnderstood - Whether somebody has accepted that an unsigned plugin is unchecked.
 * @param onUnderstood - Told when that is ticked or unticked.
 * @param isInstalling - Whether it is being installed now.
 * @param onCancel - Told to think again.
 * @param onInstall - Told to install it.
 */
const InstallReview = ({
  preview,
  isUnderstood,
  onUnderstood,
  isInstalling,
  onCancel,
  onInstall,
}: InstallReviewProps) => {
  const isUnsigned = preview.trust === 'unsigned';
  const isTrusted = preview.trust === 'trusted';
  const adds = [
    ...preview.plugin.downloadClients.map((client) => ({
      key: `client:${client.id}`,
      title: client.title,
      detail: say('screens.pluginsPanel.installReviewDialog.aDownloadClientThatDownloadsOn'),
    })),
    ...preview.plugin.sources.map((source) => ({
      key: `source:${source.id}`,
      title: source.title,
      detail: say('screens.pluginsPanel.installReviewDialog.aSourceThatPlaysFilmsStraight'),
    })),
  ];

  return (
    <>
      <DialogHeader
        closeLabel={say('common.close')}
        actions={<TrustBadge trust={preview.trust} isAsking />}
      >
        <DialogTitle>
          {say('screens.pluginsPanel.installReviewDialog.installName', {
            name: preview.plugin.name,
          })}
        </DialogTitle>
        <DialogSubtitle>
          {say('screens.pluginsPanel.installReviewDialog.versionVersionByAuthor', {
            version: preview.plugin.version,
            author: preview.plugin.author,
          })}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-5">
          {isUnsigned ? (
            <Alert
              title={say(
                'screens.pluginsPanel.installReviewDialog.valenceCannotVouchForThisPlugin',
              )}
              tone="error"
              icon={TriangleAlertIcon}
            >
              {say('screens.pluginsPanel.installReviewDialog.itIsNotSignedByThe')}
            </Alert>
          ) : isTrusted ? (
            <Alert
              title={say('screens.pluginsPanel.installReviewDialog.signedByAKeyYouTrust')}
              tone="quiet"
              icon={ShieldCheckIcon}
            >
              {say('screens.pluginsPanel.installReviewDialog.valenceHasNotCheckedThisPlugin')}
            </Alert>
          ) : null}

          {preview.warnings.map((warning) => (
            <Alert key={warning} title={warning} tone="warning" />
          ))}

          {preview.replacesVersion === null ? null : (
            <p className="text-sm text-muted">
              {say(
                'screens.pluginsPanel.installReviewDialog.thisReplacesVersionReplacesVersionKeepingIts',
                { replacesVersion: preview.replacesVersion },
              )}
            </p>
          )}

          <p className="text-sm leading-relaxed text-text">{preview.plugin.description}</p>

          <PluginPermissionList permissions={preview.plugin.permissions} />

          {preview.plugin.isSuitableForChildren ? (
            <Alert
              title={say('screens.pluginsPanel.installReviewDialog.suitableForChildren')}
              tone="quiet"
            >
              {say('screens.pluginsPanel.installReviewDialog.childrenCanUseIt')}
            </Alert>
          ) : null}

          {adds.length === 0 ? null : (
            <Section title={say('screens.pluginsPanel.installReviewDialog.itAdds')} size="quiet">
              <List>
                {adds.map((added) => (
                  <ListRow key={added.key} title={added.title} description={added.detail} />
                ))}
              </List>
            </Section>
          )}

          {isUnsigned ? (
            <Checkbox
              label={say('screens.pluginsPanel.installReviewDialog.iUnderstandThisPluginIsNot')}
              checked={isUnderstood}
              onCheckedChange={(checked) => {
                onUnderstood(checked);
              }}
            />
          ) : null}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={{ label: say('common.cancel'), onChoose: onCancel }}
        confirm={{
          label: isUnsigned
            ? say('screens.pluginsPanel.installReviewDialog.installAnyway')
            : say('common.install'),
          destructive: isUnsigned,
          loading: isInstalling,
          disabled: isUnsigned && !isUnderstood,
          onChoose: onInstall,
        }}
      />
    </>
  );
};

InstallReview.displayName = 'InstallReview';

export { InstallReview };
