import { ArrowDown, ArrowUp, Info } from "@keyline-icons/react";
import { t } from "@ValenceI18n/t";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { CardStat } from "@ValenceLabs/graphs/components/CardStat/CardStat";
import type { AdminScreenProps } from "@ValenceLabs/screens/admin/AdminScreen.types";
import "@ValenceLabs/screens/admin/admin.css";

const ReadingCards = ({ readings }: Pick<AdminScreenProps, "readings">) => {
  const { processor, memory, graphics, storage, network } = readings;
  return (
    <div className="sa-readings">
      <Card
        title={t("screens.adminArea.processor")}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={t("labsScreens.admin.aboutProcessor")}
          />
        }
      >
        <CardStat
          value={processor.value}
          trend={processor.trend}
          trendMax={100}
          trendLabel={t("screens.adminArea.overviewPanel.processorUseOverTheLastMinute")}
          tone="accent"
        />
      </Card>
      <Card
        title={t("screens.adminArea.memory")}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={t("labsScreens.admin.aboutMemory")}
          />
        }
      >
        <CardStat
          value={memory.value}
          trend={memory.trend}
          trendMax={60}
          trendLabel={t("labsScreens.admin.memoryOverTheLastMinute")}
          tone="success"
        />
      </Card>
      <Card
        title={t("screens.adminArea.graphics")}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={t("labsScreens.admin.aboutGraphics")}
          />
        }
      >
        <CardStat
          value={graphics.value}
          trend={graphics.trend}
          trendMax={100}
          trendLabel={t("labsScreens.admin.graphicsOverTheLastMinute")}
          tone="warning"
        />
      </Card>
      <Card
        title={t("screens.adminArea.storage")}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={t("labsScreens.admin.aboutStorage")}
          />
        }
      >
        <CardStat
          value={storage.value}
          trend={storage.trend}
          trendLabel={t("labsScreens.admin.diskReadsOverTheLastMinute")}
          tone="quiet"
        />
      </Card>
      <Card
        title={t("common.network")}
        actions={
          <Button
            variant="ghost"
            size="xs"
            icon={Info}
            label={t("labsScreens.admin.aboutNetwork")}
          />
        }
      >
        <CardStat
          value={
            <>
              <span className="ad-flow">
                <ArrowDown aria-hidden="true" />
                {network.value}
              </span>
              <span className="ad-flow">
                <ArrowUp aria-hidden="true" />
                {network.up}
              </span>
            </>
          }
          detail={t("screens.adminArea.networkFigure.streamingAt", { speed: network.streaming })}
          trend={network.trend}
          trendLabel={t("labsScreens.admin.networkOverTheLastMinute")}
          tone="info"
        />
      </Card>
    </div>
  );
};
ReadingCards.displayName = "ReadingCards";

export { ReadingCards };
