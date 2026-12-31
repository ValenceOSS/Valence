import { describeCastChange } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleHistory/describeCastChange";
import { useQuery } from "@tanstack/react-query";
import { History as HistoryIcon } from "@keyline-icons/react/fill";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { describeTitleValue } from "@ValenceScreens/components/AdminArea/components/SourcedField/describeTitleValue";
import { labelOfField } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/labelOfField";
import { useTitleChange } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/useTitleChange";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { TitleChange } from "@ValenceContracts/schemas/TitleEdit";
import type { TitleHistoryProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleHistory/TitleHistory.types";
import { t } from "@ValenceI18n/t";

/**
 * Names what kind of change a change set was.
 *
 * @param action - The kind of change.
 * @returns Its name.
 */
const nameOfAction = (action: TitleChange["action"]): string => {
  switch (action) {
    case "set":
      return t("screens.adminArea.sourcedField.edited");
    case "reset":
      return t("screens.jobRunner.describeJobGroup.reset");
    case "lock":
      return t("screens.adminArea.sourcedField.locked");
    case "undo":
      return t("screens.adminArea.titleDetails.undone");
    case "rematch":
      return t("screens.admin.auditActionNames.mediaMatchFixed");
  }
};

/**
 * A title's History tab: every change made to its metadata, newest first, each change set as one
 * row saying who made it and what each field went from and to, with a way to undo it.
 *
 * @param mediaId - A file of the title.
 * @param scope - The film or programme, the file's season, or the file's episode.
 * @param kind - The kind of title, which some fields are named by.
 */
const TitleHistory = ({ mediaId, scope, kind }: TitleHistoryProps) => {
  const history = useQuery(adminQueries.titleHistory(mediaId, scope));
  const { undo } = useTitleChange(mediaId, scope);

  const columns: DataTableColumn<TitleChange>[] = [
    {
      id: "when",
      header: t("screens.observabilityPage.jobHistory.when"),
      meta: { end: true },
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-muted">
          {describeSince(row.original.at, Date.now())}
        </span>
      ),
    },
    {
      id: "who",
      header: t("screens.webhookFields.webhookPanes.who"),
      meta: { end: true, hidesOnPhones: true },
      cell: ({ row }) => <span className="whitespace-nowrap">{row.original.by ?? "—"}</span>,
    },
    {
      id: "change",
      header: t("common.change"),
      meta: { end: true, hidesOnPhones: true },
      cell: ({ row }) => nameOfAction(row.original.action),
    },
    {
      id: "fields",
      header: t("screens.adminArea.titleHistory.fields"),
      meta: { fills: true },
      cell: ({ row }) => (
        <ul className="flex flex-col gap-1">
          {row.original.fields.map((one) => {
            const change =
              one.field === "cast" || one.field === "guestStars"
                ? describeCastChange(one.before, one.after)
                : null;

            return (
              <li key={one.field} className="text-sm">
                {change === null
                  ? t("screens.adminArea.titleHistory.fieldWentFromTo", {
                      field: labelOfField(one.field, kind),
                      before: describeTitleValue(one.before),
                      after: describeTitleValue(one.after),
                    })
                  : t("screens.adminArea.titleHistory.fieldChanged", {
                      field: labelOfField(one.field, kind),
                      change,
                    })}
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      id: "act",
      header: "",
      enableSorting: false,
      meta: { end: true },
      cell: ({ row }) => (
        <GroupedMenu
          label={t("common.actionsForName", { name: nameOfAction(row.original.action) })}
          groups={[
            {
              items: [
                {
                  id: "undo",
                  label: t("common.undo"),
                  onChoose: () => {
                    void undo(row.original.changeSetId);
                  },
                },
              ],
            },
          ]}
        />
      ),
    },
  ];

  return (
    <Card title={t("common.history")} padding="none">
      {history.isPending ? (
        <Spinner center="area" size="sm" label={t("common.loading")} />
      ) : history.isError ? (
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("screens.adminArea.titleHistory.theHistoryCouldNotBeRead")}
          {...(history.error.message ? { detail: history.error.message } : {})}
          onTryAgain={() => {
            void history.refetch();
          }}
          tryingAgain={history.isFetching}
        />
      ) : history.data.changes.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          size="compact"
          title={t("screens.adminArea.titleHistory.nothingChangedYet")}
        />
      ) : (
        <DataTable
          label={t("common.history")}
          columns={columns}
          rows={history.data.changes}
          getRowId={(change) => change.changeSetId}
          pageSize={25}
        />
      )}
    </Card>
  );
};

TitleHistory.displayName = "TitleHistory";

export { TitleHistory };
