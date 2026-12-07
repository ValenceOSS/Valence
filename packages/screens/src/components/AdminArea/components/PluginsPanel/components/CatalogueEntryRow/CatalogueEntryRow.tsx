import { compareVersions } from '@ValenceSDK/package/compareVersions';
import { Tooltip } from '@ValenceUI/Tooltip';
import { Puzzle as PuzzleIcon } from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { Link } from '@ValenceUI/Link';
import type { CatalogueEntryRowProps } from './CatalogueEntryRow.types';
import { say } from '@ValenceI18n/say';

/**
 * Shows one catalogue plugin, what it does and whether this server runs it, with a way to review it
 * before installing, and never offers a version older than or equal to the installed one.
 *
 * @param entry - The plugin as the catalogue lists it.
 * @param isBusy - Whether it is being fetched.
 * @param onInstall - Told somebody wants to look at installing it.
 */
const CatalogueEntryRow = ({ entry, isBusy, onInstall }: CatalogueEntryRowProps) => {
  const isCurrent =
    entry.installedVersion !== null && compareVersions(entry.installedVersion, entry.version) >= 0;

  return (
    <li className="flex items-center gap-4 px-5 py-4">
      {entry.iconUrl === null || !entry.iconUrl.startsWith('/api/') ? (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-text-muted">
          <Icon of={PuzzleIcon} size={18} />
        </span>
      ) : (
        <img src={entry.iconUrl} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-[0.9375rem] font-medium text-text">{entry.name}</span>
          <span className="text-xs text-text-muted">{entry.version}</span>
          {entry.kinds.includes('theme') ? <Badge size="sm">{say('common.theme')}</Badge> : null}
        </div>

        <Tooltip label={entry.description}>
          <p className="line-clamp-1 text-xs text-text-muted">{entry.description}</p>
        </Tooltip>

        <p className="flex flex-wrap items-center gap-x-3 text-xs text-text-muted/80">
          <span>{say('common.byAuthor', { author: entry.author })}</span>
          <Link href={entry.sourceUrl}>{say('common.source')}</Link>
        </p>
      </div>

      {!entry.isCompatible ? (
        <Badge size="sm" tone="warning">
          {say('screens.pluginsPanel.catalogueEntryRow.needsANewerValence')}
        </Badge>
      ) : isCurrent ? (
        <span className="pt-1 text-xs text-text-muted">
          {say('screens.pluginsPanel.catalogueEntryRow.installed')}
        </span>
      ) : (
        <Button size="sm" variant="confirm" isLoading={isBusy} onClick={onInstall}>
          {entry.installedVersion === null
            ? say('common.install')
            : say('common.updateToVersion', { version: entry.version })}
        </Button>
      )}
    </li>
  );
};

CatalogueEntryRow.displayName = 'CatalogueEntryRow';

export { CatalogueEntryRow };
