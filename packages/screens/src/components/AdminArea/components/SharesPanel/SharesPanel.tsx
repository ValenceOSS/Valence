import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Unlink as UnlinkIcon } from "@keyline-icons/react/fill";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { shareStanding } from "@ValenceClient/sharing/shareStanding";
import { revokeAnybodysShare } from "@ValenceClient/sharing/fetchShares";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { nameOfAsker } from "@ValenceContracts/functions/nameOfAsker";
import type { Account } from "@ValenceContracts/schemas/Account";
import type { AdminShare } from "@ValenceContracts/schemas/Share";
import { t } from "@ValenceI18n/t";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { AccountFace } from "@ValenceScreens/components/AdminArea/components/AccountFace/AccountFace";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { failureOfAnswer } from "@ValenceScreens/admin/failureOf";
import { describeShareOpens } from "@ValenceScreens/components/AdminArea/components/SharesPanel/describeShareOpens";
import { describeShareStatus } from "@ValenceScreens/components/AdminArea/components/SharesPanel/describeShareStatus";
import { shareStatusTone } from "@ValenceScreens/components/AdminArea/components/SharesPanel/shareStatusTone";

type ShareRow = AdminShare & { account: Account | undefined };

/**
 * The poster or cover a shared link points at.
 *
 * @param share - The link.
 * @returns The picture's address.
 */
const pictureOf = (share: AdminShare): string =>
  share.bookId !== null
    ? bookCoverUrl(share.bookId)
    : artworkUrl(share.seriesId ?? share.mediaId ?? "", "poster", {
        isOfTitle: true,
        size: "small",
      });

/**
 * Every link this server has handed out, whoever handed it out: what each points at, who made it,
 * what will end it, how far through its allowance it is, and a way to withdraw it.
 *
 * Withdrawing somebody else's link tells them it happened and who did it. That is deliberate — a
 * link disappearing without a word is the kind of silent act that makes a shared server feel
 * arbitrary, and whoever made it is the one who has to explain to the person holding it.
 */
const SharesPanel = () => {
  const cache = useQueryClient();
  const asked = useQuery(adminQueries.shares());
  const [withdrawing, setWithdrawing] = useState<AdminShare | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [view, setView] = useState("active");
  const live = (asked.data ?? []).filter((share) => shareStanding(share, Date.now()).isLive);
  const endedShares = (asked.data ?? []).filter(
    (share) => !shareStanding(share, Date.now()).isLive,
  );

  const accountsAsked = useQuery(adminQueries.accounts());
  const now = Date.now();
  const minute = Math.floor(now / 60_000);

  const columns = useMemo((): DataTableColumn<ShareRow>[] => {
    const at = minute * 60_000;

    return [
      {
        id: "title",
        header: t("common.title"),
        accessorFn: (share) => share.title,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-3">
            <img
              src={pictureOf(row.original)}
              alt=""
              loading="lazy"
              className="aspect-[2/3] w-7 shrink-0 rounded bg-wash object-cover"
            />
            <span className="flex min-w-0 max-w-[22rem] flex-col">
              <span className="truncate font-medium text-text">{row.original.title}</span>
              {row.original.kind === "series" ? (
                <span className="text-xs text-muted">{t("common.wholeSeries")}</span>
              ) : row.original.kind === "book" ? (
                <span className="text-xs text-muted">{t("common.book")}</span>
              ) : row.original.episode === null ? (
                <span className="text-xs text-muted">{t("common.film")}</span>
              ) : (
                <span className="truncate text-xs text-muted">
                  {[
                    row.original.episode.seasonNumber === null ||
                    row.original.episode.episodeNumber === null
                      ? null
                      : t("client.calendar.describeCalendarEntry.sSeasonNumberEEpisodeNumber", {
                          seasonNumber: row.original.episode.seasonNumber,
                          episodeNumber: row.original.episode.episodeNumber,
                        }),
                    row.original.episode.title,
                  ]
                    .filter((part) => part !== null && part !== "")
                    .join(" · ")}
                </span>
              )}
            </span>
          </span>
        ),
      },
      {
        id: "createdBy",
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.sharesPanel.handedOutBy"),
        accessorFn: (share) =>
          nameOfAsker({ profileName: share.createdByProfileName, household: share.createdByName }),
        cell: ({ row }) => {
          const { account } = row.original;

          return (
            <span className="flex min-w-0 items-center gap-2">
              {account === undefined ? null : (
                <span className="flex shrink-0 [&>*]:!size-6">
                  <AccountFace account={account} />
                </span>
              )}
              <span className="truncate text-text">
                {nameOfAsker({
                  profileName: row.original.createdByProfileName,
                  household: row.original.createdByName,
                })}
              </span>
            </span>
          );
        },
      },
      {
        id: "status",
        header: t("common.status"),
        accessorFn: (share) => describeShareStatus(share, at),
        cell: ({ row }) => (
          <Badge size="sm" tone={shareStatusTone(row.original, at)}>
            {describeShareStatus(row.original, at)}
          </Badge>
        ),
      },
      {
        id: "opened",
        header: t("common.opened"),
        accessorFn: (share) => share.views,
        cell: ({ row }) => (
          <span className="flex items-center gap-2.5 whitespace-nowrap tabular-nums text-muted">
            {describeShareOpens(row.original)}
            {row.original.viewCap === null ? null : (
              <span className="w-14">
                <Progress
                  label={t("common.opened")}
                  value={Math.min(row.original.views, row.original.viewCap)}
                  max={row.original.viewCap}
                  thin
                />
              </span>
            )}
          </span>
        ),
      },
      {
        id: "created",
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.sharesPanel.created"),
        accessorFn: (share) => share.createdAt,
        cell: ({ row }) => (
          <span
            className="whitespace-nowrap text-muted"
            title={new Date(row.original.createdAt).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          >
            {describeSince(row.original.createdAt, at)}
          </span>
        ),
      },
      {
        id: "act",
        header: "",
        enableSorting: false,
        meta: { end: true },
        cell: ({ row }) =>
          !shareStanding(row.original, at).canWithdraw ? (
            <span aria-hidden className="block" />
          ) : (
            <Button
              variant="secondary"
              size="xs"
              icon={UnlinkIcon}
              aria-label={t("common.withdrawTheLinkToTitle", { title: row.original.title })}
              onClick={() => {
                setWithdrawing(row.original);
              }}
            >
              {t("common.withdraw")}
            </Button>
          ),
      },
    ];
  }, [minute]);
  const accounts = new Map((accountsAsked.data ?? []).map((account) => [account.id, account]));
  const shown = (
    view === "active" ? live : view === "ended" ? endedShares : (asked.data ?? [])
  ).map((share): ShareRow => ({ ...share, account: accounts.get(share.createdBy) }));

  return (
    <Card
      title={t("common.sharedLinks")}
      padding="none"
      actions={
        <>
          <ToggleGroup
            label={t("common.show")}
            size="xs"
            value={view}
            onValueChange={(picked) => {
              setView(picked);
            }}
          >
            <Toggle value="active">
              {t("screens.adminArea.sharesPanel.activeCount", { count: live.length })}
            </Toggle>
            <Toggle value="ended">
              {t("screens.adminArea.sharesPanel.endedCount", { count: endedShares.length })}
            </Toggle>
            <Toggle value="all">{t("common.all")}</Toggle>
          </ToggleGroup>
          <PanelCardInfo
            label={t("screens.adminArea.sharesPanel.aboutSharedLinks")}
            detail={t("screens.adminArea.sharesPanel.anybodyHoldingOneOfTheseCan")}
          />
        </>
      }
    >
      <AlertDialog
        title={t("common.withdrawThisLink")}
        detail={
          withdrawing === null
            ? ""
            : t("screens.adminArea.sharesPanel.createdByNameSLinkToTitleStops", {
                createdByName: nameOfAsker({
                  profileName: withdrawing.createdByProfileName,
                  household: withdrawing.createdByName,
                }),
                title: withdrawing.title,
              })
        }
        confirmLabel={t("common.withdrawIt")}
        destructive
        busy={isWorking}
        open={withdrawing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setWithdrawing(null);
          }
        }}
        onConfirm={() => {
          const share = withdrawing;

          if (share === null) {
            return;
          }

          setIsWorking(true);

          void revokeAnybodysShare(share.id)
            .then(async (revoked) => {
              tellOutcome(
                t("screens.adminArea.sharesPanel.withdrewTheLink"),
                failureOfAnswer(revoked, t("common.thatLinkCouldNotBeWithdrawn")),
              );

              return cache.invalidateQueries({ queryKey: adminQueries.shares().queryKey });
            })
            .finally(() => {
              setIsWorking(false);
              setWithdrawing(null);
            });
        }}
      />

      {asked.isError ? (
        <ErrorState
          size="compact"
          title={t("screens.adminArea.sharesPanel.theLinksCouldNotBeRead")}
          tryAgainLabel={t("common.tryAgain")}
          tryingAgain={asked.isFetching}
          onTryAgain={() => {
            void asked.refetch();
          }}
        />
      ) : asked.isPending ? (
        <Spinner
          center="area"
          label={t("screens.adminArea.sharesPanel.readingTheLinks")}
          size="sm"
        />
      ) : (
        <DataTable
          label={t("common.sharedLinks")}
          columns={columns}
          rows={shown}
          getRowId={(share) => share.id}
          pageSize={15}
          height="fill"
          look="flush"
          empty={
            view === "active" && endedShares.length > 0
              ? t("screens.adminArea.sharesPanel.noActiveLinks")
              : t("screens.adminArea.sharesPanel.nobodyHasHandedOutALink")
          }
        />
      )}
    </Card>
  );
};

SharesPanel.displayName = "SharesPanel";

export { SharesPanel };
