import { TrendChart } from "@ValenceLabs/graphs/components/TrendChart/TrendChart";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { FormattedBytes } from "@ValenceScreens/components/FormattedBytes/FormattedBytes";
import { t } from "@ValenceI18n/t";
import type {
  EngineGraphsProps,
  EngineReading,
} from "@ValenceScreens/components/AdminArea/components/EngineGraphs/EngineGraphs.types";

const ENGINES = [
  { key: "render", label: t("screens.adminArea.engineGraphs.threeD") },
  { key: "copy", label: t("common.copy") },
  { key: "video", label: t("screens.adminArea.engineGraphs.video") },
  { key: "videoEnhance", label: t("screens.adminArea.engineGraphs.videoEnhance") },
] as const satisfies readonly { key: keyof EngineReading; label: string }[];

/**
 * What each engine of the graphics card has been doing, the way a task manager shows it: a small
 * graph of the last few minutes for 3D work, copies, video encoding and decoding, and the scaling
 * and colour work beside it, each with where it stands now, and a graph of the memory held on the
 * card. An engine the driver keeps no time for is left out rather than drawn idle, and where there
 * is nothing to draw at all the section is left out with it. The figures are
 * Valence's own work on the card, which is said beneath them.
 *
 * @param history - The readings so far, oldest first.
 */
const EngineGraphs = ({ history }: EngineGraphsProps) => {
  const latest = history.at(-1);
  const shown = ENGINES.filter((engine) => history.some((reading) => reading[engine.key] !== null));
  const memory = history.map((reading) => reading.memoryBytes ?? 0);
  const hasMemory = history.some((reading) => reading.memoryBytes !== null);

  if (shown.length === 0 && !hasMemory) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 px-2.5 pb-1 pt-1">
      <span className="block text-[13px] font-medium text-muted">
        {t("screens.adminArea.engineGraphs.engines")}
      </span>

      <div className="grid grid-cols-2 gap-3">
        {shown.map((engine) => (
          <div key={engine.key} className="flex min-w-0 flex-col gap-1">
            <span className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate text-muted">{engine.label}</span>
              <span className="font-medium tabular-nums text-text">
                <FormattedNumber value={Math.round(latest?.[engine.key] ?? 0)} suffix="%" />
              </span>
            </span>
            <TrendChart
              values={history.map((reading) => reading[engine.key] ?? 0)}
              ceiling={100}
              label={engine.label}
            />
          </div>
        ))}

        {hasMemory ? (
          <div className="col-span-2 flex min-w-0 flex-col gap-1">
            <span className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate text-muted">
                {t("screens.adminArea.engineGraphs.memoryOnTheCard")}
              </span>
              <span className="font-medium tabular-nums text-text">
                <FormattedBytes bytes={latest?.memoryBytes ?? 0} />
              </span>
            </span>
            <TrendChart
              values={memory}
              ceiling={Math.max(...memory, 1) * 1.25}
              label={t("screens.adminArea.engineGraphs.memoryOnTheCard")}
            />
          </div>
        ) : null}
      </div>

      <ListNote>{t("screens.adminArea.engineGraphs.onlyValencesOwnWork")}</ListNote>
    </div>
  );
};

EngineGraphs.displayName = "EngineGraphs";

export { EngineGraphs };
