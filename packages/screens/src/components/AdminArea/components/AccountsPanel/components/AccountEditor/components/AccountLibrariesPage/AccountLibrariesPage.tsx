import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PanelCard } from "@ValenceUI/PanelCard";
import { notify } from "@ValenceUI/notify";
import { setCeiling, setLibraryAccess } from "@ValenceClient/admin/fetchLibraryAccess";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { LibraryReachList } from "@ValenceScreens/components/LibraryReachList/LibraryReachList";
import { t } from "@ValenceI18n/t";
import type { LibraryReach } from "@ValenceContracts/schemas/LibraryAccess";
import type { AccountLibrariesPageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountLibrariesPage/AccountLibrariesPage.types";

const NO_SHELVES: readonly LibraryReach[] = [];

/**
 * Which libraries somebody else's account may see and the age it is limited to in each, every change
 * kept the moment it is made. A library shows the change while the server is asked, and goes back
 * where the server would not have it. Each library is kept on its own, so another can be changed
 * while one is on its way.
 *
 * @param accountId - The account.
 * @param name - Whose account it is, for saying what each control is.
 * @param onChanged - Told once a library changed, so the account is read again.
 */
const AccountLibrariesPage = ({ accountId, name, onChanged }: AccountLibrariesPageProps) => {
  const asked = useQuery(adminQueries.libraryAccess(accountId));
  const [moving, setMoving] = useState<ReadonlyMap<string, LibraryReach>>(new Map());
  const shelves = (asked.data ?? NO_SHELVES).map((shelf) => moving.get(shelf.id) ?? shelf);

  const change = async (shelf: LibraryReach, changes: Partial<LibraryReach>) => {
    if (moving.has(shelf.id)) {
      return;
    }

    const next = { ...shelf, ...changes };

    setMoving((now) => new Map(now).set(shelf.id, next));

    const isLimitChanged =
      next.maximumAge !== shelf.maximumAge || next.allowsUnrated !== shelf.allowsUnrated;
    const accessRefused =
      next.mayView === shelf.mayView
        ? null
        : await setLibraryAccess(accountId, shelf.id, next.mayView);
    const refused =
      accessRefused ??
      (next.mayView && isLimitChanged
        ? await setCeiling(
            accountId,
            shelf.id,
            next.maximumAge === null
              ? null
              : { maximumAge: next.maximumAge, allowsUnrated: next.allowsUnrated },
          )
        : null);

    if (refused !== null) {
      notify.failed(refused.message);
    }

    await onChanged();
    setMoving((now) => {
      const left = new Map(now);

      left.delete(shelf.id);

      return left;
    });
  };

  return (
    <div className="flex w-full flex-col gap-3">
      <PanelCard isFlush>
        <LibraryReachList
          isInset
          shelves={shelves}
          whose={name}
          changing={new Set(moving.keys())}
          onChange={(shelf, changes) => {
            void change(shelf, changes);
          }}
        />
      </PanelCard>

      {shelves.length === 0 || shelves.some((shelf) => shelf.mayView) ? null : (
        <p className="px-1 text-xs text-text-muted">
          {t("screens.adminArea.accountsPanel.theyCanReachNothingAtAll")}
        </p>
      )}

      {shelves.every((shelf) => shelf.maximumAge === null) ? null : (
        <p className="px-1 text-xs text-text-muted">
          {t("screens.adminArea.accountsPanel.aLimitAppliesToThisAccount")}
        </p>
      )}
    </div>
  );
};

AccountLibrariesPage.displayName = "AccountLibrariesPage";

export { AccountLibrariesPage };
