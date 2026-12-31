import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ArtworkChooser } from "@ValenceScreens/components/AdminArea/components/ArtworkChooser/ArtworkChooser";
import type { ArtworkPickerProps } from "@ValenceScreens/components/AdminArea/components/ArtworkPicker/ArtworkPicker.types";
import { t } from "@ValenceI18n/t";

/**
 * Chooses the poster, backdrop and logo a film or programme is drawn with, in a dialog over the
 * page it was opened from, for when the catalogue's own pick is the wrong one — lettering in a
 * language nobody in the house reads, a poster from another country, a backdrop that gives the
 * ending away.
 *
 * @param subject - The title being dressed, or null when the picker is closed.
 * @param onClose - Told it was dismissed.
 * @param onChanged - Told a choice was made, with the job restoring the catalogue's pick where one was
 *   needed.
 */
const ArtworkPicker = ({ subject, onClose, onChanged }: ArtworkPickerProps) => (
  <Dialog
    label={subject?.name ?? t("common.artwork")}
    open={subject !== null}
    onOpenChange={(open) => {
      if (!open) {
        onClose();
      }
    }}
  >
    <DialogHeader compact>
      <DialogTitle>{subject?.name ?? t("common.artwork")}</DialogTitle>
      <DialogSubtitle>
        {subject?.isSeries === true
          ? t("screens.adminArea.artworkPicker.reachesEveryEpisodeAndOutlivesEvery")
          : t("screens.adminArea.artworkPicker.drawsThisFilmEverywhereAndEvery")}
      </DialogSubtitle>
    </DialogHeader>

    <DialogContent>
      {subject === null ? null : <ArtworkChooser subject={subject} onChanged={onChanged} />}
    </DialogContent>

    <DialogFooter dismiss={{ label: t("common.close"), onChoose: onClose }} />
  </Dialog>
);

ArtworkPicker.displayName = "ArtworkPicker";

export { ArtworkPicker };
