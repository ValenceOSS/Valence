import { Headphones as HeadphonesIcon } from "@keyline-icons/react/fill";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { describeLength } from "@ValenceClient/books/describeLength";
import { whereFilesAre } from "@ValenceClient/books/whereFilesAre";
import { RecordingList } from "@ValenceScreens/components/AdminArea/components/AudiobookMatchDialog/components/RecordingList/RecordingList";
import { IconTile } from "@ValenceScreens/components/IconTile/IconTile";
import type { ReviewOneProps } from "@ValenceScreens/components/AdminArea/components/AudiobookAutoMatchDialog/components/ReviewOne/ReviewOne.types";
import { t } from "@ValenceI18n/t";

/**
 * One audiobook matching could not be sure of, laid out to be settled at a glance: a thin bar for how
 * far through the review this is, then the book in a well of its own — its cover, title, author and
 * how long its files last — and under it, in a well as the list's, the recordings that came closest
 * as the search shows them, each with who reads it, where it came from and whether it lasts as long
 * as the files, any of which is matched to it with a press. Where nothing came close it says so.
 *
 * @param book - The audiobook.
 * @param at - Which one of the review this is, from one.
 * @param of - How many the review holds.
 * @param candidates - The recordings that came closest, best first.
 * @param filesSeconds - How long its files last, where known.
 * @param files - Where its files are in the library, which tells it from another of the same name.
 * @param onPick - Told the recording chosen.
 */
const ReviewOne = ({ book, at, of, candidates, filesSeconds, files, onPick }: ReviewOneProps) => {
  const where = whereFilesAre(files);
  const about = [
    book.authors === null || book.authors.length === 0 ? null : book.authors.join(", "),
    filesSeconds === null || filesSeconds === 0
      ? null
      : t("screens.adminArea.audiobookMatchDialog.yourFilesLast", {
          length: describeLength(filesSeconds),
        }),
  ].filter((part) => part !== null);

  return (
    <div className="flex flex-col gap-5">
      <Progress
        label={t("screens.adminArea.audiobookMatchDialog.reviewDetail")}
        value={at}
        max={of}
        full
        thin
        detail={
          <span className="text-xs whitespace-nowrap text-muted tabular-nums">
            {t("common.doneOfTotal", { done: at.toLocaleString(), total: of.toLocaleString() })}
          </span>
        }
      />

      <div className="valence-well flex items-center gap-4 rounded-xl p-3">
        {book.hasCover ? (
          <img
            src={bookCoverUrl(book.id)}
            alt=""
            className="size-16 shrink-0 rounded-lg object-cover shadow-md"
          />
        ) : (
          <IconTile of={HeadphonesIcon} colour={null} />
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-base font-medium text-text">{book.title}</span>
          {about.length === 0 ? null : (
            <span className="truncate text-sm text-muted">{about.join(" · ")}</span>
          )}
          {where.length === 0 ? null : (
            <span className="break-all text-xs text-muted">{where.join(" · ")}</span>
          )}
        </span>
      </div>

      {candidates.length === 0 ? (
        <p className="text-sm text-muted">
          {t("screens.adminArea.audiobookMatchDialog.nothingForThisOne")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text">
            {t("screens.adminArea.audiobookMatchDialog.whichRecording")}
          </span>
          <RecordingList
            matches={candidates}
            filesSeconds={filesSeconds}
            onChoose={onPick}
            saysFilesLength={false}
            isInWell
          />
        </div>
      )}
    </div>
  );
};

ReviewOne.displayName = "ReviewOne";

export { ReviewOne };
