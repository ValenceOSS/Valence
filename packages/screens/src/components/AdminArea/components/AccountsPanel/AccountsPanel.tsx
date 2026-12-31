import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { AccountFace } from "@ValenceScreens/components/AdminArea/components/AccountFace/AccountFace";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { Icon } from "@ValenceUI/Icon";
import {
  Ban as BanFilledIcon,
  Bin as BinFilledIcon,
  Copy as CopyIcon,
  Link as LinkFilledIcon,
  Mail as MailFilledIcon,
  Plus as PlusFilledIcon,
  Plus as PlusIcon,
  RefreshCw as RefreshCwIcon,
  TriangleAlert as TriangleAlertIcon,
  Unlink as UnlinkFilledIcon,
  UserPen as UserPenFilledIcon,
  Users as UsersIcon,
} from "@keyline-icons/react/fill";
import { useCallback, useMemo, useState } from "react";
import { ActionMenu } from "@ValenceUI/ActionMenu";
import { DataTable } from "@ValenceUI/DataTable";
import { Button } from "@ValenceUI/Button";
import { ConfirmDialog } from "@ValenceUI/ConfirmDialog";
import { ScopedField } from "@ValenceUI/ScopedField";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { banAccount, removeAccount, unbanAccount } from "@ValenceClient/admin/fetchAccounts";
import { issueSetupLink } from "@ValenceClient/admin/issueSetupLink";
import { emailSetupLink } from "@ValenceClient/admin/emailSetupLink";
import { revokeSetupLink } from "@ValenceClient/admin/revokeSetupLink";
import { accountHandleOf } from "@ValenceClient/accounts/accountHandleOf";
import { notify } from "@ValenceUI/notify";
import { NothingHere } from "@ValenceUI/NothingHere";
import { Skeleton } from "@ValenceUI/Skeleton";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { DEFAULT_SETUP_LINK_LIFETIME } from "@ValenceContracts/schemas/SetupLink";
import type { IssuedSetupLink } from "@ValenceContracts/schemas/SetupLink";
import { accountStandingOf } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/accountStandingOf";
import { whatAccountsAreDoing } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/whatAccountsAreDoing";
import type { Doing } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/whatAccountsAreDoing";
import { AccountStanding } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountStanding/AccountStanding";
import { AccountEditor } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/AccountEditor";
import type { AccountEditorPage } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AccountEditor/AccountEditor.types";
import { AddAccountDialog } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/AddAccountDialog/AddAccountDialog";
import { BanDialog } from "@ValenceScreens/components/AdminArea/components/AccountsPanel/components/BanDialog/BanDialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CouldNotRead } from "@ValenceUI/CouldNotRead";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import type { DataTableColumn } from "@ValenceUI/DataTable.types";
import type { Account } from "@ValenceClient/admin/fetchAccounts";
import type { Refusal } from "@ValenceClient/admin/fetchRoles";
import type { Role } from "@ValenceContracts/schemas/Permission";
import { PanelCard } from "@ValenceUI/PanelCard";
import { t } from "@ValenceI18n/t";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";

type Asked = { kind: "ban" | "remove"; account: Account };

type Showing = "everyone" | "waiting" | "banned";

const SHOWINGS: readonly Showing[] = ["everyone", "waiting", "banned"];

const SKELETON_ROWS = 4;

const NO_LINKS: ReadonlyMap<string, IssuedSetupLink> = new Map();

const DOING_WORDS: Readonly<Record<Doing, () => string>> = {
  watching: () => t("screens.adminArea.accountsPanel.watchingNow"),
  listening: () => t("screens.adminArea.accountsPanel.listeningNow"),
  reading: () => t("screens.adminArea.accountsPanel.readingNow"),
  online: () => t("screens.adminArea.accountsPanel.onlineNow"),
};

/**
 * Which part of the list an account belongs in, beyond everyone.
 *
 * @param account - The account.
 * @returns The part, or null for one in ordinary use.
 */
const bucketOf = (account: Account): Showing | null => {
  const standing = accountStandingOf(account);

  if (standing === "banned") {
    return "banned";
  }

  return standing === "active" ? null : "waiting";
};

const NO_ACCOUNTS: Account[] = [];

const NO_ROLES: Role[] = [];

const NOBODY: readonly string[] = [];

/**
 * The roles worth showing on an account's row: all of them, less any role every account holds,
 * which says nothing about this one, unless that would leave none.
 *
 * @param roles - The account's roles.
 * @param everyones - The roles every account holds.
 * @returns The roles to show.
 */
const shownRolesOf = (roles: readonly string[], everyones: ReadonlySet<string>): string[] => {
  const telling = roles.filter((role) => !everyones.has(role));

  return telling.length === 0 ? [...roles] : telling;
};

/**
 * Who is on this server and everything about their account: who is waiting to set theirs up, who is
 * banned and who signed in lately, at a glance; adding somebody with no more than a name and handing
 * them a setup link; and, in the editor, their name, username and address, their setup link and
 * password, where they are signed in, their roles and the libraries they may see.
 *
 * A setup link can only be shown when it is made, since the server keeps no more than a hash of it,
 * so the links made here are held for as long as the page is open and offered again to copy.
 */
const AccountsPanel = () => {
  const [accountId, setAccountId] = useState<string | null>(null);
  const [editPage, setEditPage] = useState<AccountEditorPage>("profile");
  const [refusal, setRefusal] = useState<Refusal>(null);
  const [isAddingAccount, setIsAddingAccount] = useState(false);

  useAdminCommand("addAccount", () => {
    setIsAddingAccount(true);
  });
  const [search, setSearch] = useState("");
  const [showing, setShowing] = useState<Showing>("everyone");
  const [asking, setAsking] = useState<Asked | null>(null);
  const [held, setHeld] = useState<ReadonlyMap<string, IssuedSetupLink>>(NO_LINKS);
  const { may } = useWhatIMayDo();
  const mayManageAccounts = may("account.manage");
  const mayGiveRoles = may("account.roles");
  const cache = useQueryClient();

  const askedAccounts = useQuery(adminQueries.accountList());
  const askedRoles = useQuery({ ...adminQueries.roles(), enabled: mayGiveRoles });

  const accounts = askedAccounts.data?.accounts ?? NO_ACCOUNTS;
  const canEmailSetupLinks = askedAccounts.data?.canEmailSetupLinks ?? false;
  const outOfReachIds = askedAccounts.data?.outOfReach ?? NOBODY;
  const outOfReach = useMemo(() => new Set(outOfReachIds), [outOfReachIds]);
  const roles = askedRoles.data?.roles ?? NO_ROLES;
  const picked = accounts.find((account) => account.id === accountId) ?? null;
  const [now] = useState(() => Date.now());

  const reload = useCallback(async () => {
    await Promise.all([
      cache.invalidateQueries({ queryKey: adminQueries.accounts().queryKey }),
      cache.invalidateQueries({ queryKey: adminQueries.accountPermissions(accountId).queryKey }),
      cache.invalidateQueries({ queryKey: adminQueries.libraryAccess(accountId).queryKey }),
    ]);
  }, [cache, accountId]);

  const act = useCallback(
    async (run: () => Promise<Refusal>, done: string) => {
      const outcome = await run();

      setRefusal(outcome);
      tellOutcome(done, failureOfRefusal(outcome));

      if (outcome === null) {
        await reload();
      }

      return outcome === null;
    },
    [reload],
  );

  const hold = useCallback((userId: string, link: IssuedSetupLink | null) => {
    setHeld((current) => {
      const next = new Map(current);

      if (link === null) {
        next.delete(userId);
      } else {
        next.set(userId, link);
      }

      return next;
    });
  }, []);

  const openEditor = useCallback((userId: string, page: AccountEditorPage = "profile") => {
    setAccountId(userId);
    setEditPage(page);
    setRefusal(null);
  }, []);

  const copyLink = useCallback((link: IssuedSetupLink) => {
    void navigator.clipboard.writeText(link.url).then(
      () => {
        notify.worked(t("screens.adminArea.accountsPanel.copiedTheSetupLink"));
      },
      () => {
        notify.failed(t("screens.adminArea.accountsPanel.theLinkCouldNotBeCopied"));
      },
    );
  }, []);

  const makeLink = useCallback(
    async (account: Account) => {
      const made = await issueSetupLink(account.id, DEFAULT_SETUP_LINK_LIFETIME);

      if (made.kind === "refused") {
        tellOutcome("", made.refusal?.message ?? null);

        return;
      }

      hold(account.id, made.value);
      openEditor(account.id, "signIn");
      await reload();
    },
    [hold, openEditor, reload],
  );

  const emailLink = useCallback(
    async (account: Account) => {
      const link = held.get(account.id);
      const sent = await emailSetupLink(
        account.id,
        link === undefined ? { lifetimeDays: DEFAULT_SETUP_LINK_LIFETIME } : { held: link },
      );

      if (sent.kind === "answered") {
        hold(account.id, sent.value);
      }

      tellOutcome(
        t("screens.addAccountDialog.sentTheLinkToEmail", { email: account.email ?? "" }),
        sent.kind === "refused" ? (sent.refusal?.message ?? null) : null,
      );
      await reload();
    },
    [held, hold, reload],
  );

  const counts = useMemo(
    () => ({
      everyone: accounts.length,
      waiting: accounts.filter((account) => bucketOf(account) === "waiting").length,
      banned: accounts.filter((account) => bucketOf(account) === "banned").length,
    }),
    [accounts],
  );

  const shown = useMemo(() => {
    const looking = search.trim().toLowerCase();

    return accounts
      .filter((account) => showing === "everyone" || bucketOf(account) === showing)
      .filter(
        (account) =>
          account.name.toLowerCase().includes(looking) ||
          (account.username ?? "").toLowerCase().includes(looking) ||
          (account.email ?? "").toLowerCase().includes(looking),
      )
      .sort((first, second) =>
        first.name.localeCompare(second.name, undefined, { sensitivity: "base" }),
      );
  }, [accounts, search, showing]);

  const roleColours = useMemo(() => new Map(roles.map((role) => [role.name, role.color])), [roles]);
  const everyonesRoles = useMemo(
    () =>
      accounts.length < 2
        ? new Set<string>()
        : new Set(
            (accounts[0]?.roles ?? []).filter((role) =>
              accounts.every((account) => account.roles.includes(role)),
            ),
          ),
    [accounts],
  );

  const sessions = useQuery(adminQueries.sessions());
  const doing = useMemo(() => whatAccountsAreDoing(sessions.data ?? []), [sessions.data]);
  const columns = useMemo<DataTableColumn<Account>[]>(
    () => [
      {
        id: "name",
        header: t("common.name"),
        accessorFn: (account) => account.name,
        cell: ({ row }) => (
          <Button
            variant="bare"
            size="none"
            label={t("common.editName", { name: row.original.name })}
            hasTooltip={false}
            className="flex min-w-0 items-center gap-3 text-start"
            onClick={() => {
              openEditor(row.original.id);
            }}
          >
            <span className="relative flex shrink-0">
              <AccountFace account={row.original} />
              {doing.has(row.original.id) ? (
                <span
                  aria-hidden
                  className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full bg-success ring-2 ring-[var(--card-face)]"
                />
              ) : null}
            </span>

            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-text">{row.original.name}</span>
              <span className="truncate text-xs text-text-muted">
                {row.original.email === null || row.original.username === null
                  ? accountHandleOf(row.original)
                  : t("screens.adminArea.accountsPanel.handleAndEmail", {
                      handle: accountHandleOf({ username: row.original.username }),
                      email: row.original.email,
                    })}
              </span>
            </span>
          </Button>
        ),
      },
      {
        id: "roles",
        header: t("common.roles"),
        enableSorting: false,
        cell: ({ row }) =>
          row.original.roles.length === 0 ? (
            <span className="text-xs text-text-muted">
              {t("screens.adminArea.accountsPanel.noRoles")}
            </span>
          ) : (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {shownRolesOf(row.original.roles, everyonesRoles).map((role) => (
                <span key={role} className="flex items-center gap-1.5 text-sm text-text">
                  <span
                    className="size-2 shrink-0 rounded-full ring-1 ring-inset ring-[var(--surface-divider)]"
                    style={{ backgroundColor: roleColours.get(role) ?? "transparent" }}
                  />
                  {role}
                </span>
              ))}
            </span>
          ),
      },
      {
        id: "state",
        header: t("common.status"),
        accessorFn: (account) => accountStandingOf(account),
        cell: ({ row }) => <AccountStanding account={row.original} now={now} />,
      },
      {
        id: "signedIn",
        header: t("screens.adminArea.accountsPanel.lastSignedIn"),
        accessorFn: (account) => account.lastSignedInAt ?? "",
        cell: ({ row }) => {
          const isDoing = doing.get(row.original.id);

          return isDoing !== undefined ? (
            <span className="text-xs font-medium text-success">{DOING_WORDS[isDoing]()}</span>
          ) : (
            <span
              className="text-xs text-text-muted"
              title={
                row.original.lastSignedInAt === null
                  ? undefined
                  : new Date(row.original.lastSignedInAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
              }
            >
              {row.original.lastSignedInAt === null
                ? t("common.never")
                : describeSince(row.original.lastSignedInAt, now)}
            </span>
          );
        },
      },
      {
        id: "act",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const account = row.original;
          const link = held.get(account.id) ?? null;
          const standing = accountStandingOf(account);
          const isWaiting =
            standing === "waiting" || standing === "expired" || standing === "cannotSignIn";

          return (
            <span className="flex items-center justify-end gap-1">
              {!isWaiting ? null : link === null ? (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    void makeLink(account);
                  }}
                >
                  {t("screens.setupLinkSection.newLink")}
                  <Icon of={RefreshCwIcon} size={14} />
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    copyLink(link);
                  }}
                >
                  {t("common.copyLink")}
                  <Icon of={CopyIcon} size={14} />
                </Button>
              )}

              <ActionMenu
                label={t("common.actionsForName", { name: account.name })}
                groups={[
                  {
                    items: [
                      {
                        id: "edit",
                        label: t("screens.adminArea.accountsPanel.editAccount"),
                        icon: <Icon of={UserPenFilledIcon} size={15} />,
                        onChoose: () => {
                          openEditor(account.id);
                        },
                      },
                    ],
                  },
                  {
                    items: [
                      ...(link === null
                        ? []
                        : [
                            {
                              id: "copy",
                              label: t("common.copyLink"),
                              icon: <Icon of={CopyIcon} size={15} />,
                              onChoose: () => {
                                copyLink(link);
                              },
                            },
                          ]),
                      {
                        id: "link",
                        label: isWaiting
                          ? t("screens.setupLinkSection.newLink")
                          : t("screens.adminArea.accountsPanel.sendASetupLink"),
                        icon: <Icon of={LinkFilledIcon} size={15} />,
                        onChoose: () => {
                          void makeLink(account);
                        },
                      },
                      ...(!canEmailSetupLinks || account.email === null
                        ? []
                        : [
                            {
                              id: "email",
                              label: t("screens.setupLinkHandover.sendByEmail"),
                              icon: <Icon of={MailFilledIcon} size={15} />,
                              onChoose: () => {
                                void emailLink(account);
                              },
                            },
                          ]),
                      ...(account.setup.state !== "waiting"
                        ? []
                        : [
                            {
                              id: "revoke",
                              label: t("common.withdrawIt"),
                              icon: <Icon of={UnlinkFilledIcon} size={15} />,
                              onChoose: () => {
                                hold(account.id, null);
                                void act(
                                  () => revokeSetupLink(account.id),
                                  t("screens.setupLinkSection.theLinkNoLongerWorks"),
                                );
                              },
                            },
                          ]),
                    ],
                  },
                  {
                    items:
                      !mayManageAccounts || outOfReach.has(account.id)
                        ? []
                        : [
                            {
                              id: "ban",
                              label: account.isBanned
                                ? t("common.letBackIn")
                                : t("screens.adminArea.accountsPanel.ban"),
                              icon: <Icon of={BanFilledIcon} size={15} />,
                              onChoose: () => {
                                if (account.isBanned) {
                                  void act(
                                    () => unbanAccount(account.id),
                                    t("screens.adminArea.accountsPanel.accountUnbanned"),
                                  );

                                  return;
                                }

                                setAsking({ kind: "ban", account });
                              },
                            },
                            {
                              id: "remove",
                              label: t("screens.adminArea.accountsPanel.deleteAccount"),
                              icon: <Icon of={BinFilledIcon} size={15} />,
                              isDestructive: true,
                              onChoose: () => {
                                setAsking({ kind: "remove", account });
                              },
                            },
                          ],
                  },
                ]}
              />
            </span>
          );
        },
      },
    ],
    [
      act,
      doing,
      everyonesRoles,
      mayManageAccounts,
      outOfReach,
      roleColours,
      held,
      now,
      canEmailSetupLinks,
      openEditor,
      makeLink,
      emailLink,
      copyLink,
      hold,
    ],
  );

  const pickedLink = picked === null ? null : (held.get(picked.id) ?? null);

  return (
    <div className="flex flex-col gap-4">
      <ConfirmDialog
        title={t("screens.adminArea.accountsPanel.deleteThisAccount")}
        detail={
          asking?.kind === "remove"
            ? t("screens.adminArea.accountsPanel.nameGoesAndSoDoesEvery", {
                name: asking.account.name,
              })
            : ""
        }
        confirmLabel={t("screens.adminArea.accountsPanel.deleteAccount")}
        isDestructive
        isOpen={asking?.kind === "remove"}
        onClose={() => {
          setAsking(null);
        }}
        onConfirm={() => {
          if (asking === null) {
            return;
          }

          const { account } = asking;

          setAsking(null);
          void act(
            () => removeAccount(account.id),
            t("common.deletedName", { name: account.name }),
          );
        }}
      />

      <BanDialog
        name={asking?.kind === "ban" ? asking.account.name : null}
        onClose={() => {
          setAsking(null);
        }}
        onBan={(reason) => {
          if (asking === null) {
            return;
          }

          const { account } = asking;

          setAsking(null);
          void act(
            () => banAccount(account.id, reason),
            t("screens.adminArea.accountsPanel.bannedName", { name: account.name }),
          );
        }}
      />

      <AddAccountDialog
        isOpen={isAddingAccount}
        canEmailSetupLinks={canEmailSetupLinks}
        onClose={() => {
          setIsAddingAccount(false);
        }}
        onAdded={(added) => {
          if (added.setupLink !== null) {
            hold(added.account.id, added.setupLink);
          }

          void reload();
        }}
        onEdit={(userId) => {
          openEditor(userId);
        }}
      />

      {refusal === null || picked !== null ? null : (
        <p
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/40 bg-danger/10 p-4 text-sm text-text"
        >
          <Icon of={TriangleAlertIcon} size={18} tone="danger" className="mt-0.5 shrink-0" />
          {refusal.message}
        </p>
      )}

      <PanelCard
        title={t("common.accounts")}
        isFlush
        actions={
          <>
            <ScopedField
              label={t("screens.adminArea.accountsPanel.findSomebodyByNameOrUsername")}
              isLabelHidden
              placeholder={t("common.findSomebody")}
              value={search}
              onValueChange={setSearch}
              choices={[
                {
                  label: t("screens.adminArea.accountsPanel.whoToShow"),
                  options: SHOWINGS.map((one) => ({
                    id: one,
                    label:
                      one === "everyone"
                        ? t("screens.adminArea.accountsPanel.everyoneCount", {
                            count: counts.everyone,
                          })
                        : one === "waiting"
                          ? t("screens.adminArea.accountsPanel.waitingForSetupCount", {
                              count: counts.waiting,
                            })
                          : t("screens.adminArea.accountsPanel.bannedCount", {
                              count: counts.banned,
                            }),
                  })),
                  value: showing,
                  onChange: (id) => {
                    const chosen = SHOWINGS.find((one) => one === id);

                    if (chosen !== undefined) {
                      setShowing(chosen);
                    }
                  },
                },
              ]}
              className="w-80 max-w-full"
            />

            <PanelCardAction
              icon={PlusFilledIcon}
              onClick={() => {
                setIsAddingAccount(true);
              }}
            >
              {t("screens.addAccountDialog.addAnAccount")}
            </PanelCardAction>
          </>
        }
      >
        {askedAccounts.isError ? (
          <CouldNotRead
            said={t("screens.adminArea.accountsPanel.theAccountsCouldNotBeRead")}
            isTryingAgain={askedAccounts.isFetching}
            onTryAgain={() => {
              void askedAccounts.refetch();
              void askedRoles.refetch();
            }}
          />
        ) : askedAccounts.isPending ? (
          <div
            className="flex flex-col gap-3 p-5"
            aria-busy
            aria-label={t("screens.adminArea.accountsPanel.readingTheAccounts")}
          >
            {Array.from({ length: SKELETON_ROWS }, (_, at) => (
              <div key={at} className="flex items-center gap-3">
                <Skeleton shape="round" className="size-8" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="ms-auto h-4 w-20" />
              </div>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <NothingHere
            of={UsersIcon}
            title={t("screens.adminArea.accountsPanel.nobodyHasAnAccountYet")}
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsAddingAccount(true);
                }}
              >
                <Icon of={PlusIcon} size={15} />
                {t("screens.addAccountDialog.addAnAccount")}
              </Button>
            }
          />
        ) : (
          <div className="flex flex-col">
            <DataTable
              label={t("common.accounts")}
              columns={columns}
              rows={shown}
              getRowId={(account) => account.id}
              pageSize={25}
              height="fills"
              emptyMessage={t("common.nobodyHereMatchesThat")}
            />
          </div>
        )}
      </PanelCard>

      <AccountEditor
        account={accountId === null ? null : picked}
        page={editPage}
        onPage={setEditPage}
        onClose={() => {
          setAccountId(null);
          setRefusal(null);
        }}
        now={now}
        held={pickedLink}
        onHeld={(link) => {
          if (picked !== null) {
            hold(picked.id, link);
          }
        }}
        canEmailSetupLinks={canEmailSetupLinks}
        isOutOfReach={picked !== null && outOfReach.has(picked.id)}
        roles={roles}
        onChanged={reload}
        onBan={(account) => {
          setAsking({ kind: "ban", account });
        }}
        onLetBackIn={(account) => {
          void act(
            () => unbanAccount(account.id),
            t("screens.adminArea.accountsPanel.accountUnbanned"),
          );
        }}
      />
    </div>
  );
};

AccountsPanel.displayName = "AccountsPanel";

export { AccountsPanel };
