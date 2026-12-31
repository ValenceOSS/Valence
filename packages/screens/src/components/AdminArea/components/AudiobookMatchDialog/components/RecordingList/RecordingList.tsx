import {
  ChevronRight as ChevronRightIcon,
  Headphones as HeadphonesIcon,
} from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { describeLength } from "@ValenceClient/books/describeLength";
import { whereFilesAre } from "@ValenceClient/books/whereFilesAre";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import { AUDIOBOOK_SOURCE_NAMES } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/AUDIOBOOK_SOURCE_NAMES";
import type { RecordingListProps } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/RecordingList/RecordingList.types";
import { t } from "@ValenceI18n/t";

const CLOSE_LENGTH = 0.03;

/**
 * The recordings a catalogue found for an audiobook, under how long the book's own files last: each
 * with its square cover, who wrote and reads it on one line, the catalogue it came from, its series,
 * year, language and publisher on the next, and how long it lasts — marked as the same length where
 * it is within a few percent of the files, and otherwise with how much longer or shorter it is, since
 * another length is the quickest sign of another edition. An abridged recording says so.
 *
 * @param matches - The recordings, best fit first.
 * @param filesSeconds - How long the book's files last, where known.
 * @param files - Where the book's files are in the library, said above them with how long they
 *   last, so a book can be told from another of the same name.
 * @param onChoose - Told the recording chosen.
 * @param saysFilesLength - Whether it says above them how long the files last, where nothing beside
 *   it already does.
 * @param isInWell - Whether the recordings sit in a well of their own, as a list of things to choose
 *   between does elsewhere in the admin area.
 */
const RecordingList = ({
  matches,
  filesSeconds,
  files = [],
  onChoose,
  saysFilesLength = true,
  isInWell = false,
}: RecordingListProps) => (
  <div className="flex flex-col gap-1">
    {!saysFilesLength || filesSeconds === null || filesSeconds === 0 ? null : (
      <p className="px-3 text-xs text-muted">
        {t("screens.adminArea.audiobookMatchDialog.yourFilesLast", {
          length: describeLength(filesSeconds),
        })}
      </p>
    )}
    {!saysFilesLength || files.length === 0 ? null : (
      <p className="break-all px-3 text-xs text-muted">{whereFilesAre(files).join(" · ")}</p>
    )}
    {matches.length === 0 ? null : (
      <ul
        className={
          isInWell
            ? "valence-well flex flex-col divide-y divide-line overflow-hidden rounded-xl"
            : "flex flex-col gap-0.5"
        }
      >
        {matches.map((match) => {
          const difference =
            filesSeconds === null || match.runtimeSeconds === null || filesSeconds === 0
              ? null
              : match.runtimeSeconds - filesSeconds;
          const who = [
            match.authors.length === 0 ? null : match.authors.join(", "),
            match.narrators.length === 0
              ? null
              : t("screens.adminArea.audiobookMatchDialog.readByNames", {
                  names: match.narrators.join(", "),
                }),
          ].filter((part) => part !== null);
          const about = [
            AUDIOBOOK_SOURCE_NAMES[match.source](),
            match.series === null
              ? null
              : match.series.position === null
                ? match.series.name
                : `${match.series.name} #${match.series.position.toString()}`,
            match.year?.toString() ?? null,
            match.language,
            match.publisher,
          ].filter((part) => part !== null);

          return (
            <li key={`${match.source}:${match.id}`}>
              <Button
                variant="ghost"
                size="xs"
                aria-label={match.title}
                tooltip={false}
                morph={false}
                className={cn(
                  "w-full items-center gap-3 px-3 py-2.5 h-auto justify-start whitespace-normal text-start [&>.v-btn-text]:contents",
                  isInWell ? "rounded-none" : "",
                )}
                onClick={() => {
                  onChoose(match);
                }}
              >
                {match.coverUrl === null ? (
                  <IconTile of={HeadphonesIcon} colour={null} />
                ) : (
                  <img
                    src={match.coverUrl}
                    alt=""
                    className="size-12 shrink-0 rounded-md object-cover"
                    loading="lazy"
                  />
                )}

                <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-medium text-text">
                      {match.subtitle === null ? match.title : `${match.title}: ${match.subtitle}`}
                    </span>
                    {match.isAbridged ? (
                      <Badge size="sm" tone="warning">
                        {t("screens.adminArea.audiobookMatchDialog.abridged")}
                      </Badge>
                    ) : null}
                  </span>
                  {who.length === 0 ? null : (
                    <span className="truncate text-xs text-text">{who.join(" · ")}</span>
                  )}
                  {about.length === 0 ? null : (
                    <span className="truncate text-xs text-muted">{about.join(" · ")}</span>
                  )}
                </span>

                <span className="flex shrink-0 flex-col items-end gap-1">
                  {match.runtimeSeconds === null ? null : (
                    <span className="text-xs text-text tabular-nums">
                      {describeLength(match.runtimeSeconds)}
                    </span>
                  )}
                  {difference === null || filesSeconds === null ? null : Math.abs(difference) /
                      filesSeconds <=
                    CLOSE_LENGTH ? (
                    <Badge size="sm" tone="success">
                      {t("screens.adminArea.audiobookMatchDialog.aboutAsLongAsYours")}
                    </Badge>
                  ) : (
                    <Badge size="sm" tone="warning">
                      {t(
                        difference > 0
                          ? "screens.adminArea.audiobookMatchDialog.lengthLonger"
                          : "screens.adminArea.audiobookMatchDialog.lengthShorter",
                        { length: describeLength(Math.abs(difference)) },
                      )}
                    </Badge>
                  )}
                </span>

                <Icon of={ChevronRightIcon} size={15} tone="muted" className="shrink-0" />
              </Button>
            </li>
          );
        })}
      </ul>
    )}
  </div>
);

RecordingList.displayName = "RecordingList";

export { RecordingList };
