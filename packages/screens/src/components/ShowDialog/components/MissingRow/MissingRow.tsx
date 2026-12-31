import { useState } from "react";
import { Info as InfoIcon } from "@keyline-icons/react";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { describeMissingEpisode } from "@ValenceClient/library/describeMissingEpisode";
import { nameEpisodeOnTheWay } from "@ValenceClient/requests/nameEpisodeOnTheWay";
import { STATUS_BADGE_TONES } from "@ValenceScreens/requests/STATUS_BADGE_TONES";
import { MissingEpisodeDialog } from "@ValenceScreens/components/ShowDialog/components/MissingRow/components/MissingEpisodeDialog/MissingEpisodeDialog";
import type { MissingRowProps } from "@ValenceScreens/components/ShowDialog/components/MissingRow/MissingRow.types";
import { t } from "@ValenceI18n/t";

/**
 * An episode the catalogue says exists and this library does not have, drawn in place among the ones
 * it does — so a gap is visible where it falls rather than being something to notice by counting.
 * Where somebody has asked for it already, it says how far it has got. Asking for it is done from
 * the page about it, or for the rest of the season above the list.
 *
 * @param showTitle - The show it is from.
 * @param episodeNumber - Which episode is missing.
 * @param title - What the catalogue calls it.
 * @param stillUrl - The catalogue's own still, where it has one.
 * @param airs - When it aired or airs, in words, where the catalogue dates it.
 * @param overview - What the catalogue says happens in it, which is what there is to read about it.
 * @param seasonNumber - Which season it is in, where it has one.
 * @param logoMediaId - An episode of the show that has its lettering.
 * @param castMediaId - An episode of the show to read the cast from.
 * @param genres - The show's genres.
 * @param onOpenPerson - Told which performer to open, where opening one is offered.
 * @param onRequest - Told to ask for what is missing, from the page about it, where whoever is
 *   watching may ask.
 * @param onTheWay - How far it has got, where somebody asked for it.
 */
const MissingRow = ({
  showTitle,
  episodeNumber,
  title,
  stillUrl,
  airs,
  overview,
  seasonNumber,
  logoMediaId,
  castMediaId,
  genres,
  onOpenPerson,
  onRequest,
  onTheWay = null,
}: MissingRowProps) => {
  const [isReading, setIsReading] = useState(false);
  const named =
    title === undefined
      ? t("screens.showDialog.missingRow.episodeEpisodeNumber", {
          episodeNumber: episodeNumber.toString(),
        })
      : `${episodeNumber.toString()}. ${title}`;
  const standing = describeMissingEpisode(airs ?? "", null);
  const hasOverview = overview !== undefined && overview !== null && overview !== "";

  return (
    <div className="flex flex-wrap items-center gap-3 py-3">
      <span className="flex min-w-[min(100%,24rem)] flex-1 basis-96 items-center gap-4 text-start">
        <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-[calc(20px*var(--round))] bg-wash ring-1 ring-border sm:w-36">
          {stillUrl === null || stillUrl === undefined ? null : (
            <img
              src={stillUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover opacity-40 grayscale"
            />
          )}
        </span>

        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-sm font-medium text-muted">{named}</span>
          <span className="text-xs text-muted">{standing}</span>
        </span>
      </span>

      {onTheWay === null && !hasOverview ? null : (
        <span className="ms-auto flex shrink-0 items-center gap-2">
          {onTheWay === null ? null : (
            <Badge
              size="md"
              soft
              tone={
                onTheWay === "downloading"
                  ? STATUS_BADGE_TONES.busy
                  : onTheWay === "awaitingApproval"
                    ? STATUS_BADGE_TONES.warning
                    : STATUS_BADGE_TONES.waiting
              }
            >
              {nameEpisodeOnTheWay(onTheWay)}
            </Badge>
          )}

          {!hasOverview ? null : (
            <Button
              variant="secondary"
              icon={InfoIcon}
              label={t("common.aboutTitle", { title: title ?? named })}
              onClick={() => {
                setIsReading(true);
              }}
            />
          )}
        </span>
      )}

      <MissingEpisodeDialog
        isOpen={isReading}
        showTitle={showTitle}
        title={named}
        episodeNumber={episodeNumber}
        seasonNumber={seasonNumber}
        airs={airs}
        stillUrl={stillUrl}
        overview={overview}
        logoMediaId={logoMediaId}
        castMediaId={castMediaId}
        genres={genres}
        onOpenPerson={onOpenPerson}
        onRequest={onRequest}
        onTheWay={onTheWay}
        onClose={() => {
          setIsReading(false);
        }}
      />
    </div>
  );
};

MissingRow.displayName = "MissingRow";

export { MissingRow };
