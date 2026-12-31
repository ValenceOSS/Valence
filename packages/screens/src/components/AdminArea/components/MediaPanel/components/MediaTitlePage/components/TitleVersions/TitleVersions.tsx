import { useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { chooseVersion } from "@ValenceClient/admin/chooseVersion";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { VersionRow } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleVersions/components/VersionRow/VersionRow";
import type { VersionChoiceRequest } from "@ValenceContracts/schemas/VersionChoice";
import type { TitleVersionsProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleVersions/TitleVersions.types";
import { t } from "@ValenceI18n/t";

/**
 * A film's versions on its Files tab, such as a theatrical and an extended cut: what each is
 * called, and which plays by default, each kept through every scan.
 *
 * @param versions - The versions, the one playing by default first.
 * @param paths - Where each file is, by its id.
 * @param onSplit - Opens Fix match for one version alone, where it is really a different film.
 */
const TitleVersions = ({ versions, paths, onSplit }: TitleVersionsProps) => {
  const cache = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  const choose = async (mediaId: string, choice: VersionChoiceRequest) => {
    setBusy(mediaId);

    const problem = await chooseVersion(mediaId, choice);

    setBusy(null);

    if (problem !== null) {
      failed(problem.problem);

      return;
    }

    worked(t("screens.adminArea.titleDetails.saved"));
    await cache.invalidateQueries({ queryKey: adminQueries.key });
    await cache.invalidateQueries({ queryKey: libraryQueries.key });
  };

  return (
    <Card title={t("screens.adminArea.titleVersions.versions")}>
      <div className="@container flex flex-col gap-1">
        <ul className="flex flex-col divide-y divide-line">
          {versions.map((version, at) => {
            const path = paths[version.lead.id] ?? "";

            return (
              <VersionRow
                key={version.lead.id}
                file={path.split(/[\\/]/u).at(-1) ?? version.name}
                label={version.lead.versionLabel ?? null}
                isDefault={at === 0}
                isBusy={busy === version.lead.id}
                onLabel={(label) => {
                  void choose(version.lead.id, { label });
                }}
                onDefault={() => {
                  void choose(version.lead.id, { isStanding: true });
                }}
                {...(onSplit === undefined
                  ? {}
                  : {
                      onSplit: () => {
                        onSplit(version);
                      },
                    })}
              />
            );
          })}
        </ul>
        <p className="font-body text-xs text-muted">
          {t("screens.adminArea.titleVersions.namesAndTheDefaultAreKept")}
        </p>
      </div>
    </Card>
  );
};

TitleVersions.displayName = "TitleVersions";

export { TitleVersions };
