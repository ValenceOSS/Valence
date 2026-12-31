import { t } from "@ValenceI18n/t";
import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import { DOINGS } from "@ValenceLabs/screens/admin/DOINGS";
import type { Happening } from "@ValenceLabs/screens/admin/Happening.types";
import { STATES } from "@ValenceLabs/screens/admin/STATES";
import "@ValenceLabs/screens/admin/admin.css";

const ActivityCard = ({ activity }: { activity: readonly Happening[] }) => {
  const columns: DataTableColumn<Happening>[] = [
    {
      accessorKey: "who",
      header: t("screens.webhookFields.webhookPanes.who"),
      size: 190,
      cell: ({ row }) => (
        <span className="sa-who">
          <Avatar name={row.original.who} size="xs" tooltip={false} />
          {row.original.who}
        </span>
      ),
    },
    {
      accessorKey: "title",
      header: t("screens.adminArea.overviewPanel.whatIsOn"),
      size: 260,
      meta: { fills: true },
      cell: ({ row }) => (
        <span className="sa-what">
          <span>{t(DOINGS[row.original.doing])}</span> <b>{row.original.title}</b>
        </span>
      ),
    },
    {
      accessorKey: "device",
      header: t("common.device"),
      size: 170,
      meta: { hidesOnPhones: true },
    },
    {
      accessorKey: "state",
      header: t("common.status"),
      size: 200,
      cell: ({ row }) => {
        const state = STATES[row.original.state];
        return (
          <Badge tone={state.tone} shine={state.tone === "working"} soft>
            {t(state.words)}
          </Badge>
        );
      },
    },
    {
      accessorKey: "when",
      header: t("screens.observabilityPage.jobHistory.when"),
      size: 140,
      meta: { end: true },
    },
  ];
  return (
    <Card
      title={t("labsScreens.admin.recentActivity")}
      actions={
        <Button variant="ghost" size="xs">
          {t("common.seeAll")}
        </Button>
      }
      padding="none"
    >
      <DataTable
        label={t("labsScreens.admin.recentActivity")}
        columns={columns}
        rows={[...activity]}
        getRowId={(row) => row.id}
        look="flush"
      />
    </Card>
  );
};
ActivityCard.displayName = "ActivityCard";

export { ActivityCard };
