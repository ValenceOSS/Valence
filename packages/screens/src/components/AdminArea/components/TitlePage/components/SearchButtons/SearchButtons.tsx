import { SearchList as SearchListIcon } from "@keyline-icons/react";
import { Search as SearchFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { nameSearchScope } from "@ValenceClient/requests/nameSearchScope";
import type { SearchButtonsProps } from "@ValenceScreens/components/AdminArea/components/TitlePage/components/SearchButtons/SearchButtons.types";
import { t } from "@ValenceI18n/t";

/**
 * The two searches for one season or episode of a title, as a pair of quiet buttons: search for it
 * automatically, or search by hand and pick — for a season, from its season packs.
 *
 * @param scope - The season, and the episode where it is one.
 * @param onSearch - Called to search for it automatically, where that can be done.
 * @param onInteractiveSearch - Called to search by hand, where that can be done.
 */
const SearchButtons = ({ scope, onSearch, onInteractiveSearch }: SearchButtonsProps) => {
  const name = nameSearchScope(scope);

  return (
    <span className="flex shrink-0 items-center gap-0.5">
      {onSearch === undefined ? null : (
        <Button
          variant="ghost"
          size="sm"
          label={t("screens.adminArea.titlePage.searchForName", { name })}
          onClick={() => {
            onSearch(scope);
          }}
          icon={SearchFilledIcon}
        ></Button>
      )}
      {onInteractiveSearch === undefined ? null : (
        <Button
          variant="ghost"
          size="sm"
          label={t("screens.adminArea.titlePage.interactiveSearchForName", { name })}
          onClick={() => {
            onInteractiveSearch(scope);
          }}
          icon={SearchListIcon}
        ></Button>
      )}
    </span>
  );
};

SearchButtons.displayName = "SearchButtons";

export { SearchButtons };
