import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import type { StudiosRailProps } from "@ValenceScreens/components/RequestsPage/components/StudiosRail/StudiosRail.types";
import { t } from "@ValenceI18n/t";

/**
 * The studios, drawn as their marks rather than their names, so the row is read the way a shelf of
 * logos is. Each mark is shown in its own colours on a white tile, since most are drawn in dark ink
 * that would vanish on a dark one.
 * Choosing one shows everything of theirs the catalogue lists.
 *
 * @param studios - The studios to show.
 * @param onOpen - Told which studio was chosen.
 */
const StudiosRail = ({ studios, onOpen }: StudiosRailProps) => (
  <Rail title={t("screens.requestsPage.studiosRail.studios")} cards="person">
    {studios.map((studio) => (
      <div key={studio.id} className="group/studio relative">
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          aria-label={studio.name}
          onClick={() => {
            onOpen(studio.id);
          }}
          className="absolute inset-0 z-10 rounded-[calc(24px*var(--round))]"
        />
        <span className="flex h-24 w-full items-center justify-center rounded-[calc(24px*var(--round))] bg-cloud px-6 ring-1 ring-border">
          {studio.logoUrl === null ? (
            <span className="text-sm font-semibold text-void">{studio.name}</span>
          ) : (
            <img
              src={studio.logoUrl}
              alt={studio.name}
              loading="lazy"
              className="max-h-12 w-auto max-w-full object-contain [transition:scale_0.3s_var(--ease-out)] group-hover/studio:scale-[1.04] motion-reduce:transition-none"
            />
          )}
        </span>
      </div>
    ))}
  </Rail>
);

StudiosRail.displayName = "StudiosRail";

export { StudiosRail };
