import { useState } from "react";
import { t } from "@ValenceI18n/t";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { CardSparkline } from "@ValenceLabs/graphs/components/CardSparkline/CardSparkline";
import type { AdminScreenProps } from "@ValenceLabs/screens/admin/AdminScreen.types";
import "@ValenceLabs/screens/admin/admin.css";

const LoadCard = ({ load }: Pick<AdminScreenProps, "load">) => {
  const [range, setRange] = useState<string | null>("week");
  return (
    <Card
      title={t("screens.adminArea.overviewPanel.serverLoad")}
      actions={
        <Select
          size="sm"
          value={range}
          onValueChange={setRange}
          aria-label={t("tv.player.streamStats.range")}
        >
          <SelectItem value="hour">{t("client.admin.logRanges.lastHour")}</SelectItem>
          <SelectItem value="day">{t("client.admin.logRanges.last24Hours")}</SelectItem>
          <SelectItem value="week">{t("client.admin.logRanges.last7Days")}</SelectItem>
        </Select>
      }
    >
      <div className="ad-load">
        <div className="ad-facts">
          <span>
            <b>{load.average}</b>
            {t("screens.adminArea.overviewPanel.loadFigures.average")}
          </span>
          <span>
            <b>{load.peak}</b>
            {t("labsScreens.admin.peakAt", { when: load.peakAt })}
          </span>
          <span>
            <b>{load.streams}</b>
            {t("labsScreens.admin.mostStreamsAtOnce")}
          </span>
          <span>
            <b>{load.watched}</b>
            {t("common.watched")}
          </span>
        </div>
        <CardSparkline
          label={t("labsScreens.admin.serverLoadOverTime")}
          points={load.trend}
          size="lg"
          tone="accent"
        />
      </div>
    </Card>
  );
};
LoadCard.displayName = "LoadCard";

export { LoadCard };
