import { RefreshCw } from "@keyline-icons/react";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { t } from "@ValenceI18n/t";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { ShareBar } from "@ValenceLabs/core/components/ShareBar/ShareBar";
import type { AdminScreenProps } from "@ValenceLabs/screens/admin/AdminScreen.types";
import "@ValenceLabs/screens/admin/admin.css";

const DiskCard = ({ disk }: Pick<AdminScreenProps, "disk">) => {
  const { films, shows, music, valence } = disk.parts;
  const free = disk.total - films - shows - music - valence;
  return (
    <Card
      title={t("screens.adminArea.overviewPanel.diskUsage")}
      actions={
        <>
          <Button variant="ghost" size="xs" icon={RefreshCw}>
            {t("screens.adminArea.overviewPanel.diskUsageCard.rescan")}
          </Button>
          <Button variant="secondary" size="xs">
            {t("common.manage")}
          </Button>
        </>
      }
    >
      <div className="sa-disk">
        <ShareBar
          label={t("phone.theVideoRemote.aRemoteChoice.labelValue", {
            label: disk.path,
            value: formatBytes(disk.total),
          })}
          total={disk.total}
          format={(amount) => formatBytes(amount)}
          headline={{
            value: formatBytes(free),
            caption: t("screens.adminArea.overviewPanel.diskUsageCard.freeOfTheDrive", {
              total: formatBytes(disk.total),
            }),
          }}
          parts={[
            { label: t("common.films"), amount: films },
            { label: t("common.shows"), amount: shows },
            { label: t("common.music"), amount: music },
            { label: t("common.valence"), amount: valence },
          ]}
        />
      </div>
    </Card>
  );
};
DiskCard.displayName = "DiskCard";

export { DiskCard };
