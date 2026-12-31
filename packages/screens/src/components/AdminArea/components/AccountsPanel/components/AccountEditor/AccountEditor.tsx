import { useState } from "react";
import { Ban as BanIcon, UserCheck as UserCheckIcon } from "@keyline-icons/react/duotone";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { AccountWindow } from "@ValenceScreens/components/AccountWindow/AccountWindow";
import { HouseholdProfiles } from "@ValenceScreens/components/HouseholdProfiles/HouseholdProfiles";
import { DeviceList } from "@ValenceScreens/components/DeviceList/DeviceList";
import { AccountStreamLimits } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountStreamLimits/AccountStreamLimits";
import { t } from "@ValenceI18n/t";
import { accountEditorGroups } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/accountEditorGroups";
import { accountEditorPageDetail } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/accountEditorPageDetail";
import { AccountEditorHead } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountEditorHead/AccountEditorHead";
import { KeptAccountFaceEditor } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/KeptAccountFaceEditor/KeptAccountFaceEditor";
import { AccountLibrariesPage } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountLibrariesPage/AccountLibrariesPage";
import { AccountProfilePage } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountProfilePage/AccountProfilePage";
import { AccountRolesPage } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountRolesPage/AccountRolesPage";
import { AccountSecurityPage } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/components/AccountSecurityPage/AccountSecurityPage";
import type {
  AccountEditorPage,
  AccountEditorProps,
} from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/AccountEditor.types";

const PAGES: readonly AccountEditorPage[] = [
  "profile",
  "profiles",
  "signIn",
  "devices",
  "streaming",
  "roles",
  "libraries",
];

/**
 * Whether a page the list handed back is one of the editor's.
 *
 * @param page - What was chosen.
 * @returns Whether it names a page.
 */
const isPage = (page: string): page is AccountEditorPage =>
  PAGES.some((candidate) => candidate === page);

/**
 * Somebody else's account, opened by an administrator and laid out as that person's own account is:
 * whose it is and every page of it down the left, lit in the account's colour, and the page chosen
 * beside them. Every change is kept the moment it is made, so there is no button to save and nothing
 * outstanding when it is shut. Banning, or letting a banned account back in, sits at the foot of the
 * list where somebody's own account offers to sign out, unless the account is out of reach.
 *
 * @param account - The account, or nothing while none is open.
 * @param page - Which page is showing.
 * @param onPage - Told which page to move to.
 * @param onClose - Told it was dismissed.
 * @param now - When it is, for saying how long a setup link has left.
 * @param held - The setup link made for it on this page, the only time it can be shown.
 * @param onHeld - Told of a setup link made or stopped.
 * @param canEmailSetupLinks - Whether the server sends setup links by email.
 * @param isOutOfReach - Whether the server would refuse to ban it, as it does somebody's own account.
 * @param roles - Every role on the server.
 * @param onChanged - Told once something changed, so the account is read again.
 * @param onBan - Told to ask about banning it.
 * @param onLetBackIn - Told to let it back in.
 */
const AccountEditor = ({
  account,
  page,
  onPage,
  onClose,
  now,
  held,
  onHeld,
  canEmailSetupLinks,
  isOutOfReach,
  roles,
  onChanged,
  onBan,
  onLetBackIn,
}: AccountEditorProps) => {
  const { may } = useWhatIMayDo();
  const mayManageAccounts = may("account.manage");
  const mayGiveRoles = may("account.roles");
  const [changingFaceOf, setChangingFaceOf] = useState<string | null>(null);
  const isChangingFace = account !== null && changingFaceOf === account.id;
  const [isSendingFace, setIsSendingFace] = useState(false);
  const groups = accountEditorGroups({
    manageAccounts: mayManageAccounts,
    giveRoles: mayGiveRoles,
  });
  const pages = groups.flatMap((group) => group.items);
  const chosen = pages.find((candidate) => candidate.value === page) ?? pages.at(0);
  const showing = chosen !== undefined && isPage(chosen.value) ? chosen.value : "profile";
  const readAgain = () => {
    void onChanged();
  };
  const changeFace =
    mayManageAccounts && account !== null
      ? () => {
          setChangingFaceOf(account.id);
        }
      : null;

  return (
    <>
      <AccountWindow
        label={
          account === null ? t("common.account") : t("common.editName", { name: account.name })
        }
        isOpen={account !== null}
        onClose={onClose}
        colour={account?.face?.colour ?? account?.profile?.colour ?? null}
        lead={
          account === null ? null : (
            <AccountEditorHead
              account={account}
              now={now}
              isSendingFace={isSendingFace}
              onChangeFace={changeFace}
            />
          )
        }
        groups={groups}
        actions={
          account === null || !mayManageAccounts || isOutOfReach
            ? []
            : [
                account.isBanned
                  ? {
                      id: "letBackIn",
                      label: t("common.letBackIn"),
                      icon: UserCheckIcon,
                      onChoose: () => {
                        onLetBackIn(account);
                      },
                    }
                  : {
                      id: "ban",
                      label: t("screens.adminArea.accountsPanel.ban"),
                      icon: BanIcon,
                      isDestructive: true,
                      onChoose: () => {
                        onBan(account);
                      },
                    },
              ]
        }
        showing={showing}
        startsOnTheList={page === "profile"}
        onShow={(next) => {
          if (isPage(next)) {
            onPage(next);
          }
        }}
        title={chosen?.label ?? t("common.profile")}
        fills={showing === "devices"}
        detail={accountEditorPageDetail(showing)}
      >
        {account === null ? null : showing === "profile" ? (
          <AccountProfilePage
            key={account.id}
            account={account}
            isSendingFace={isSendingFace}
            onChangeFace={changeFace}
            onKept={readAgain}
          />
        ) : showing === "profiles" ? (
          <HouseholdProfiles accountId={account.id} />
        ) : showing === "signIn" ? (
          <AccountSecurityPage
            account={account}
            held={held}
            canEmail={canEmailSetupLinks}
            mayManage={mayManageAccounts}
            onHeld={onHeld}
            onChanged={onChanged}
          />
        ) : showing === "devices" ? (
          <DeviceList key={account.id} accountId={account.id} />
        ) : showing === "streaming" ? (
          <AccountStreamLimits accountId={account.id} />
        ) : showing === "roles" ? (
          <AccountRolesPage
            accountId={account.id}
            name={account.name}
            roles={roles}
            onChanged={onChanged}
          />
        ) : (
          <AccountLibrariesPage accountId={account.id} name={account.name} onChanged={onChanged} />
        )}
      </AccountWindow>

      {account === null ? null : (
        <KeptAccountFaceEditor
          account={account}
          isOpen={isChangingFace}
          onClose={() => {
            setChangingFaceOf(null);
          }}
          onSending={setIsSendingFace}
          onKept={readAgain}
        />
      )}
    </>
  );
};

AccountEditor.displayName = "AccountEditor";

export { AccountEditor };
