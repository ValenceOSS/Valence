import { FolderOpen as FolderOpenIcon, Search as SearchIcon } from "@keyline-icons/react";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import type { EmptyLibraryProps } from "@ValenceScreens/components/LibraryBrowser/components/EmptyLibrary/EmptyLibrary.types";
import { t } from "@ValenceI18n/t";

/**
 * Says why there is nothing on screen, which is three different situations and three different
 * answers: a search that matched nothing, one library that is empty while others are not, and a
 * server with nothing scanned anywhere. Only the last is a reason to talk about scanning.
 *
 * @param search - What was searched for, where anything was.
 * @param libraryName - The library being looked at, where one is chosen.
 * @param hasContentElsewhere - Whether any other library has anything in it.
 * @param canManage - Whether whoever is reading this could do anything about it.
 * @param onManage - Told that they would like to, where they can.
 */
const EmptyLibrary = ({
  search,
  libraryName,
  hasContentElsewhere,
  canManage = false,
  onManage,
}: EmptyLibraryProps) => {
  if (search !== "") {
    return (
      <EmptyState
        icon={SearchIcon}
        title={t("screens.libraryBrowser.emptyLibrary.nothingMatchesSearch", { search })}
        detail={t("screens.libraryBrowser.emptyLibrary.tryFewerWordsOrADifferent")}
      />
    );
  }

  return (
    <EmptyState
      icon={FolderOpenIcon}
      title={
        !hasContentElsewhere
          ? t("screens.libraryBrowser.emptyLibrary.nothingHasBeenScannedYet")
          : libraryName === null
            ? t("screens.libraryBrowser.emptyLibrary.nothingInThisLibraryYet")
            : t("screens.libraryBrowser.emptyLibrary.nothingInNameYet", { name: libraryName })
      }
      detail={canManage ? t("common.scanItOrAddFilesTo") : t("common.askTheServerAdminToScan")}
      {...(onManage === undefined
        ? {}
        : {
            action: { label: t("common.scanIt"), onPress: onManage },
          })}
    />
  );
};

EmptyLibrary.displayName = "EmptyLibrary";

export { EmptyLibrary };
