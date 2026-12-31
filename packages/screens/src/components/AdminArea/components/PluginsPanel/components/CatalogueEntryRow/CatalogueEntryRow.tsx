import { compareVersions } from "@ValenceSDK/package/compareVersions";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { PluginLogo } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/PluginLogo/PluginLogo";
import type { CatalogueEntryRowProps } from "@ValenceScreens/components/AdminArea/components/PluginsPanel/components/CatalogueEntryRow/CatalogueEntryRow.types";
import { t } from "@ValenceI18n/t";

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
    <ListRow
      inline
      title={entry.name}
      media={<PluginLogo iconUrl={entry.iconUrl} />}
      description={
        <span className="flex flex-col gap-1">
          <span className="line-clamp-2">{entry.description}</span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="tabular-nums">{entry.version}</span>
            <span>{t("common.byAuthor", { author: entry.author })}</span>
            <Link href={entry.sourceUrl} look="muted" newTabText={t("common.opensInANewTab")}>
              {t("common.source")}
            </Link>
            {entry.kinds.includes("theme") ? (
              <Badge size="xs" tone="quiet" soft icon={null}>
                {t("common.theme")}
              </Badge>
            ) : null}
          </span>
        </span>
      }
    >
      {!entry.isCompatible ? (
        <Badge size="sm" tone="warning" soft icon={null}>
          {t("screens.pluginsPanel.catalogueEntryRow.needsANewerValence")}
        </Badge>
      ) : isCurrent ? (
        <Badge size="sm" tone="quiet" soft icon={null}>
          {t("screens.pluginsPanel.catalogueEntryRow.installed")}
        </Badge>
      ) : (
        <Button size="sm" variant="primary" shape="pill" loading={isBusy} onClick={onInstall}>
          {entry.installedVersion === null
            ? t("common.install")
            : t("common.updateToVersion", { version: entry.version })}
        </Button>
      )}
    </ListRow>
  );
};

CatalogueEntryRow.displayName = "CatalogueEntryRow";

export { CatalogueEntryRow };
