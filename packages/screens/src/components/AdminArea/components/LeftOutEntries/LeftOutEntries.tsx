import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { bringBack } from "@ValenceClient/library/bringBack";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { failureOfThrown } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { pathInLibrary } from "@ValenceScreens/components/AdminArea/pathInLibrary";
import { t } from "@ValenceI18n/t";
import type { LeftOut } from "@ValenceContracts/schemas/LeftOut";
import type { LeftOutEntriesProps } from "@ValenceScreens/components/AdminArea/components/LeftOutEntries/LeftOutEntries.types";

/**
 * The files and folders left out of a library, each with why and a way to include it again, so the
 * next scan reads it.
 *
 * @param libraryId - The library.
 * @param libraryPath - Where the library is, so each path is shown from inside it.
 * @param entries - What is left out.
 */
const LeftOutEntries = ({ libraryId, libraryPath, entries }: LeftOutEntriesProps) => {
  const cache = useQueryClient();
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
    <ul className="valence-well my-3 flex flex-col divide-y divide-line rounded-xl">
      {entries.map((leftOut) => {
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
  );
};

LeftOutEntries.displayName = "LeftOutEntries";

export { LeftOutEntries };
