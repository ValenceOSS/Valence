import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { t } from "@ValenceI18n/t";
import type { PosterMatchListProps } from "@ValenceScreens/components/AdminArea/components/PosterMatchList/PosterMatchList.types";

const GOOD_FIT = 85;

/**
 * What a catalogue offered for a name, each with its poster or cover, title, year and a line about
 * it, and how well it fits where that was worked out, to choose one from.
 *
 * @param matches - What was offered.
 * @param busyId - The one being acted on, which shows it is.
 * @param onChoose - Told which was chosen.
 */
const PosterMatchList = ({ matches, busyId = null, onChoose }: PosterMatchListProps) => (
  <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto">
    {matches.map((match) => (
      <li key={match.id}>
        <Button
          variant="ghost"
          size="xs"
          morph={false}
          className="w-full items-start gap-4 p-2 h-auto justify-start whitespace-normal text-start [&>.v-btn-text]:contents"
          loading={busyId === match.id}
          onClick={() => {
            onChoose(match.id);
          }}
        >
          <span className="relative aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg bg-raised">
            {match.posterUrl === null ? null : (
              <img
                src={match.posterUrl}
                alt=""
                loading="lazy"
                className="absolute inset-0 size-full object-cover"
              />
            )}
          </span>

          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-2">
              <span className="text-sm font-medium text-text">
                {match.title}
                {match.year === null ? "" : ` (${match.year.toString()})`}
              </span>
              {match.score === undefined ? null : (
                <Badge size="sm" tone={match.score >= GOOD_FIT ? "success" : "quiet"}>
                  {t("common.percent", { value: match.score.toString() })}
                </Badge>
              )}
            </span>
            <span className="line-clamp-2 font-body text-xs text-muted">{match.detail}</span>
          </span>
        </Button>
      </li>
    ))}
  </ul>
);

PosterMatchList.displayName = "PosterMatchList";

export { PosterMatchList };
