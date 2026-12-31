import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { bringBack } from "@ValenceClient/library/bringBack";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { failureOfThrown } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { pathInLibrary } from "@ValenceScreens/components/AdminArea/pathInLibrary";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { t } from "@ValenceI18n/t";
import type { LeftOut } from "@ValenceContracts/schemas/LeftOut";
import type { LeftOutListProps } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LeftOutList/LeftOutList.types";

/**
 * The files and folders a library's scans pass over, as one row of its settings saying how many,
 * with them listed beneath, each with why it was left out and a way to bring it back so the next scan
 * reads it again.
 *
 * @param libraryId - The library.
 * @param libraryPath - Where the library is, so each path is shown from inside it.
 */
const LeftOutList = ({ libraryId, libraryPath }: LeftOutListProps) => {
  const cache = useQueryClient();
  const asked = useQuery(libraryQueries.leftOut(libraryId));
  const [returning, setReturning] = useState<string | null>(null);

  const back = async (leftOut: LeftOut) => {
    setReturning(leftOut.id);

    const failure = await failureOfThrown(() => bringBack(libraryId, leftOut.id));
    const shown = pathInLibrary(leftOut.path, libraryPath);

    setReturning(null);
    tellOutcome(t("screens.adminArea.leftOutList.pathIsBack", { path: shown }), failure);

    if (failure === null) {
      await cache.invalidateQueries({ queryKey: libraryQueries.leftOut(libraryId).queryKey });
    }
  };

  return (
    <div className="flex flex-col">
      <ListRow
        title={t("screens.adminArea.leftOutList.leftOutOfThisLibrary")}
        {...(asked.data?.length === 0
          ? { description: t("screens.adminArea.leftOutList.nothingIsLeftOut") }
          : {})}
        info={
          <SettingInfo
            name={t("screens.adminArea.leftOutList.leftOutOfThisLibrary")}
            detail={t("screens.adminArea.leftOutList.filesAndFoldersThisLibrarysScans")}
          />
        }
      >
        {asked.data === undefined || asked.data.length === 0 ? null : (
          <span className="text-sm tabular-nums text-muted">
            {t("common.count.items", { count: asked.data.length })}
          </span>
        )}
      </ListRow>

      {asked.isError ? (
        <p role="alert" className="py-3 text-sm text-error">
          {t("screens.adminArea.leftOutList.whatIsLeftOutCouldNot")}
        </p>
      ) : asked.data === undefined || asked.data.length === 0 ? null : (
        <ul className="valence-well my-3 flex flex-col divide-y divide-line rounded-xl">
          {asked.data.map((leftOut) => {
            const shown = pathInLibrary(leftOut.path, libraryPath);

            return (
              <li key={leftOut.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-medium text-text">{shown}</span>

                    {leftOut.isFolder ? (
                      <Badge size="sm">{t("screens.observabilityPage.jobHistory.folder")}</Badge>
                    ) : null}
                  </span>

                  {leftOut.note === null ? null : (
                    <span className="truncate text-xs text-muted">{leftOut.note}</span>
                  )}
                </span>

                <Button
                  variant="secondary"
                  size="xs"
                  aria-label={t("screens.adminArea.leftOutList.bringPathBack", { path: shown })}
                  tooltip={false}
                  loading={returning === leftOut.id}
                  onClick={() => {
                    void back(leftOut);
                  }}
                >
                  {t("common.bringBack")}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

LeftOutList.displayName = "LeftOutList";

export { LeftOutList };
