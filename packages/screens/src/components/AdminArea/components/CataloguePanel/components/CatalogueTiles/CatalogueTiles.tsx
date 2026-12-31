import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { TITLE_STATUS_NAMES } from "@ValenceClient/requests/TITLE_STATUS_NAMES";
import { TITLE_STATUSES } from "@ValenceContracts/schemas/AdminCatalogue";
import { TITLE_STATUS_TONES } from "@ValenceScreens/requests/TITLE_STATUS_TONES";
import type { TitleStatus } from "@ValenceContracts/schemas/AdminCatalogue";
import type { CatalogueTilesProps } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/CatalogueTiles/CatalogueTiles.types";
import { t } from "@ValenceI18n/t";

/**
 * The Catalogue's statuses as a row of choices to filter by, each with its mark, its name and how
 * many titles stand there, the same mark each poster wears. A status nothing stands at is left out,
 * unless it is the one chosen.
 *
 * @param counts - How many titles stand at each status.
 * @param total - How many titles there are in all.
 * @param value - The status chosen, or every one.
 * @param onChange - Told the status chosen.
 */
const CatalogueTiles = ({ counts, total, value, onChange }: CatalogueTilesProps) => {
  const pills: {
    id: TitleStatus | "all";
    label: string;
    count: number;
  }[] = [
    { id: "all", label: t("common.everything"), count: total },
    ...TITLE_STATUSES.filter((status) => counts[status] > 0 || status === value).map((status) => ({
      id: status,
      label: TITLE_STATUS_NAMES[status],
      count: counts[status],
    })),
  ];

  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        const chosen = pills.find((pill) => pill.id === next);

        if (chosen !== undefined) {
          onChange(chosen.id);
        }
      }}
    >
      <TabList label={t("common.status")} look="underline" size="sm" className="w-max">
        {pills.map((pill) => (
          <Tab key={pill.id} value={pill.id}>
            <span className="flex items-center gap-2">
              {pill.id === "all" ? null : (
                <Badge
                  size="xs"
                  tone={TITLE_STATUS_TONES[pill.id].badge}
                  icon={TITLE_STATUS_TONES[pill.id].icon ?? null}
                  aria-hidden="true"
                />
              )}
              {pill.label}
              <span className="text-xs tabular-nums text-muted">{pill.count.toLocaleString()}</span>
            </span>
          </Tab>
        ))}
      </TabList>
    </Tabs>
  );
};

CatalogueTiles.displayName = "CatalogueTiles";

export { CatalogueTiles };
