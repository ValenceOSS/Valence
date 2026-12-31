import { seriesAuthors } from "@ValenceClient/books/seriesAuthors";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { BookRow } from "@ValenceScreens/components/BookRow/BookRow";
import type { SeriesDialogProps } from "@ValenceScreens/components/SeriesDialog/SeriesDialog.types";
import { t } from "@ValenceI18n/t";

/**
 * A series of books opened from its card on the shelf: every book in it, in the order they are
 * read, each wearing its place on its cover, and each opening as any book does.
 *
 * @param series - The series, or nothing while none is open.
 * @param isOpen - Whether it is open, where it is kept while it stands aside, such as while one of
 *   its books is open; open whenever there is a series, otherwise.
 * @param isHeard - Whether these are audiobooks, drawn in the shape their library chooses.
 * @param onClose - Told to close it.
 * @param onOpen - Told which book was chosen.
 */
const SeriesDialog = ({
  series,
  isOpen = series !== null,
  isHeard = false,
  onClose,
  onOpen,
}: SeriesDialogProps) => {
  const authors = series === null ? [] : seriesAuthors(series);

  return (
    <Dialog
      label={series?.name ?? t("common.aSeries2")}
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{series?.name ?? ""}</DialogTitle>
        <DialogSubtitle>
          {[t("common.count.books", { count: series?.books.length ?? 0 }), ...authors].join(" · ")}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        {series === null ? null : (
          <BookRow
            title={t("screens.seriesDialog.inOrder")}
            books={series.books}
            isHeard={isHeard}
            onOpen={onOpen}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

SeriesDialog.displayName = "SeriesDialog";

export { SeriesDialog };
