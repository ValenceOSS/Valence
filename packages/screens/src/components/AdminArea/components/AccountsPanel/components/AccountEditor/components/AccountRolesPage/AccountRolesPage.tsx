import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PanelCard } from "@ValenceUI/PanelCard";
import { SettingList } from "@ValenceUI/SettingList";
import { SettingRow } from "@ValenceUI/SettingRow";
import { Switch } from "@ValenceUI/Switch";
import { RoleTile } from "@ValenceScreens/components/RoleTile/RoleTile";
import { ADMINISTRATOR } from "@ValenceContracts/schemas/Permission";
import { notify } from "@ValenceUI/notify";
import { assignRole, removeRole } from "@ValenceClient/admin/fetchRoles";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { t } from "@ValenceI18n/t";
import type { AccountRolesPageProps } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountRolesPage/AccountRolesPage.types";

/**
 * Which roles somebody else's account holds, one switch each with the role's mark as the role editor
 * draws it and how much it allows, each given or taken back the moment it is switched. A switch shows where it was moved to
 * while the server is asked, and goes back where the server would not have it.
 *
 * @param accountId - The account.
 * @param name - Whose account it is, for saying what each switch is.
 * @param roles - Every role on the server.
 * @param onChanged - Told once a role was given or taken back, so the account is read again.
 */
const AccountRolesPage = ({ accountId, name, roles, onChanged }: AccountRolesPageProps) => {
  const held = useQuery(adminQueries.accountPermissions(accountId));
  const holds = new Set((held.data?.roles ?? []).map((role) => role.id));
  const [moving, setMoving] = useState<ReadonlyMap<string, boolean>>(new Map());

  const toggle = async (roleId: string, isOn: boolean) => {
    setMoving((current) => new Map(current).set(roleId, isOn));

    const refused = await (isOn ? assignRole(accountId, roleId) : removeRole(accountId, roleId));

    if (refused !== null) {
      notify.failed(refused.message);
    }

    await onChanged();

    setMoving((current) => {
      const next = new Map(current);

      next.delete(roleId);

      return next;
    });
  };

  if (roles.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        {t("screens.adminArea.accountsPanel.thereAreNoRolesYet")}
      </p>
    );
  }

  return (
    <PanelCard isFlush>
      <SettingList isInset>
        {roles.map((role) => (
          <SettingRow
            key={role.id}
            title={role.name}
            description={
              role.permissions.includes(ADMINISTRATOR)
                ? t("common.everything")
                : t("common.count.permissions", { count: role.permissions.length })
            }
            icon={
              <RoleTile
                color={role.color}
                grantsEverything={role.permissions.includes(ADMINISTRATOR)}
              />
            }
          >
            <Switch
              label={t("screens.adminArea.accountsPanel.whetherNameHoldsName2", {
                name,
                name2: role.name,
              })}
              isLabelHidden
              isOn={moving.get(role.id) ?? holds.has(role.id)}
              disabled={held.data === undefined || moving.has(role.id)}
              onToggle={() => {
                void toggle(role.id, !(moving.get(role.id) ?? holds.has(role.id)));
              }}
            />
          </SettingRow>
        ))}
      </SettingList>
    </PanelCard>
  );
};

AccountRolesPage.displayName = "AccountRolesPage";

export { AccountRolesPage };
