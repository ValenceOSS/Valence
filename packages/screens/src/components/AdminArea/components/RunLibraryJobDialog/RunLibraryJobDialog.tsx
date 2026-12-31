import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { LibraryPicker } from "@ValenceScreens/components/AdminArea/components/LibraryPicker/LibraryPicker";
import type { RunLibraryJobDialogProps } from "@ValenceScreens/components/AdminArea/components/RunLibraryJobDialog/RunLibraryJobDialog.types";

/**
 * Asks which libraries a library job should run against before it starts, every one of them ticked
 * to begin with, so running it on all of them is still one press. A job that deletes something says
 * so, and its button says what it is about to do.
 *
 * @param definition - The job to run, or null while the dialog is shut.
 * @param libraries - The libraries it can run against.
 * @param onClose - Called when it is dismissed.
 * @param onRun - Called with the job and the ids of the libraries chosen.
 */
const RunLibraryJobDialog = ({
  definition,
  libraries,
  onClose,
  onRun,
}: RunLibraryJobDialogProps) => {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(libraries.map((library) => library.id)),
  );
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const kind = definition?.kind ?? null;

  if (kind !== openedFor) {
    setOpenedFor(kind);
    setChosen(new Set(libraries.map((library) => library.id)));
  }

  const picked = libraries.filter((library) => chosen.has(library.id)).map((library) => library.id);

  return (
    <Dialog
      label={
        definition === null
          ? t("screens.adminArea.runLibraryJobDialog.runThisJob")
          : t("common.runLabel", { label: translateMessage(definition.label) })
      }
      open={definition !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      {definition === null ? null : (
        <>
          <DialogHeader close closeLabel={t("common.close")}>
            <DialogTitle>
              {definition.destructive
                ? t("screens.adminArea.runLibraryJobDialog.actionQuestion", {
                    action: translateMessage(definition.label),
                  })
                : translateMessage(definition.label)}
            </DialogTitle>
            <DialogSubtitle>
              {definition.destructive
                ? t("common.descriptionThisCannotBeUndone", {
                    description: translateMessage(definition.description),
                  })
                : translateMessage(definition.description)}
            </DialogSubtitle>
          </DialogHeader>

          <DialogContent>
            <LibraryPicker libraries={libraries} chosen={chosen} onChange={setChosen} />
          </DialogContent>

          <DialogFooter
            dismiss={{ label: t("common.cancel"), onChoose: onClose }}
            confirm={{
              label:
                picked.length === libraries.length
                  ? definition.destructive
                    ? t("screens.adminArea.runLibraryJobDialog.actionOnEveryLibrary", {
                        action: translateMessage(definition.label),
                      })
                    : t("screens.adminArea.runLibraryJobDialog.runOnEveryLibrary")
                  : definition.destructive
                    ? t("screens.adminArea.runLibraryJobDialog.actionOnCountLibraries", {
                        action: translateMessage(definition.label),
                        count: picked.length,
                      })
                    : t("screens.adminArea.runLibraryJobDialog.runOnCountLibraries", {
                        count: picked.length,
                      }),
              onChoose: () => {
                onRun(definition.kind, picked);
              },
              disabled: picked.length === 0,
              destructive: definition.destructive,
            }}
          />
        </>
      )}
    </Dialog>
  );
};

RunLibraryJobDialog.displayName = "RunLibraryJobDialog";

export { RunLibraryJobDialog };
