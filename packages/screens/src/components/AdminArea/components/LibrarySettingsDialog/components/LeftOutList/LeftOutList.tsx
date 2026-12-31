import { useQuery } from "@tanstack/react-query";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { LeftOutEntries } from "@ValenceScreens/components/AdminArea/components/LeftOutEntries/LeftOutEntries";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { t } from "@ValenceI18n/t";
import type { LeftOutListProps } from "./LeftOutList.types";

/**
 * The files and folders a library's scans pass over, as one row of its settings saying how many,
 * with them listed beneath, each with why it was left out and a way to bring it back so the next scan
 * reads it again.
 *
 * @param libraryId - The library.
 * @param libraryPath - Where the library is, so each path is shown from inside it.
 */
const LeftOutList = ({ libraryId, libraryPath }: LeftOutListProps) => {
  const asked = useQuery(libraryQueries.leftOut(libraryId));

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
        <LeftOutEntries libraryId={libraryId} libraryPath={libraryPath} entries={asked.data} />
      )}
    </div>
  );
};

LeftOutList.displayName = "LeftOutList";

export { LeftOutList };
