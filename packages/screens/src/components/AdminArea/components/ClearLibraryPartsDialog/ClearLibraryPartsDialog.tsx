import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import { useState } from "react";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { LIBRARY_PARTS_BY_KIND } from "@ValenceContracts/schemas/LibraryPart";
import { readsAgainAfterClearing } from "@ValenceCore/functions/readsAgainAfterClearing";
import { LibraryPicker } from "@ValenceScreens/components/AdminArea/components/LibraryPicker/LibraryPicker";
import { describeLibraryPart } from "@ValenceScreens/components/AdminArea/describeLibraryPart";
import type { LibraryPart } from "@ValenceContracts/schemas/LibraryPart";
import type { ClearLibraryPartsDialogProps } from "@ValenceScreens/components/AdminArea/components/ClearLibraryPartsDialog/ClearLibraryPartsDialog.types";

const GROUPS: { name: string; parts: LibraryPart[] }[] = [
  {
    name: t("screens.adminArea.clearLibraryPartsDialog.aboutEachTitle"),
    parts: ["descriptions", "cast", "ageRatings", "trailers"],
  },
  { name: t("screens.adminArea.clearLibraryPartsDialog.pictures"), parts: ["artwork", "logos"] },
  {
    name: t("screens.adminArea.clearLibraryPartsDialog.madeByValence"),
    parts: ["previews", "scrubPreviews", "intros"],
  },
  { name: t("common.music"), parts: ["albumCovers", "artistPictures", "lyrics", "musicVideos"] },
];

/**
 * Asks which libraries to clear, and which parts of them, before erasing anything. Every library is
 * ticked to begin with and no part is, so nothing goes that was not chosen.
 *
 * Only the parts the ticked libraries actually have are offered — album covers for music, trailers
 * for films and shows — so the list shrinks and grows as libraries are ticked and cleared, and a part
 * that stops being offered stops being chosen. Anything whose return means reading every file again
 * says so before it is agreed to, because on a large library that is hours.
 *
 * @param definition - The clearing job, or null while the dialog is shut.
 * @param libraries - The libraries it can clear parts of.
 * @param onClose - Called when it is dismissed.
 * @param onClear - Called with the job, the ids of the libraries chosen and the parts chosen.
 */
const ClearLibraryPartsDialog = ({
  definition,
  libraries,
  onClose,
  onClear,
}: ClearLibraryPartsDialogProps) => {
  const [chosen, setChosen] = useState<ReadonlySet<string>>(
    () => new Set(libraries.map((library) => library.id)),
  );
  const [ticked, setTicked] = useState<ReadonlySet<LibraryPart>>(() => new Set());
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const kind = definition?.kind ?? null;

  if (kind !== openedFor) {
    setOpenedFor(kind);
    setChosen(new Set(libraries.map((library) => library.id)));
    setTicked(new Set());
  }

  const picked = libraries.filter((library) => chosen.has(library.id));
  const offered = new Set(picked.flatMap((library) => LIBRARY_PARTS_BY_KIND[library.kind]));
  const parts = GROUPS.flatMap((group) => group.parts).filter(
    (part) => offered.has(part) && ticked.has(part),
  );

  return (
    <Dialog
      label={
        definition === null ? t("common.clearAndFetchAgain") : translateMessage(definition.label)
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
            <DialogTitle>{`${translateMessage(definition.label)}?`}</DialogTitle>
            <DialogSubtitle>
              {t("common.descriptionThisCannotBeUndone", {
                description: translateMessage(definition.description),
              })}
            </DialogSubtitle>
          </DialogHeader>

          <DialogContent>
            <div className="flex flex-col gap-6">
              <LibraryPicker libraries={libraries} chosen={chosen} onChange={setChosen} />

              <fieldset className="flex flex-col gap-5">
                <legend className="mb-3 text-xs font-medium text-muted">
                  {t("screens.adminArea.clearLibraryPartsDialog.whatToClear")}
                </legend>

                {offered.size === 0 ? (
                  <p className="text-sm text-muted">
                    {picked.length === 0
                      ? t("screens.adminArea.clearLibraryPartsDialog.chooseALibraryToSeeWhat")
                      : t(
                          "screens.adminArea.clearLibraryPartsDialog.nothingInTheseLibrariesIsFetched",
                        )}
                  </p>
                ) : null}

                {GROUPS.filter((group) => group.parts.some((part) => offered.has(part))).map(
                  (group) => (
                    <div key={group.name} className="flex flex-col gap-3">
                      <span className="text-sm font-medium text-text">{group.name}</span>

                      {group.parts
                        .filter((part) => offered.has(part))
                        .map((part) => (
                          <Checkbox
                            key={part}
                            {...describeLibraryPart(part)}
                            checked={ticked.has(part)}
                            onCheckedChange={(isChecked) => {
                              const next = new Set(ticked);

                              if (isChecked) {
                                next.add(part);
                              } else {
                                next.delete(part);
                              }

                              setTicked(next);
                            }}
                          />
                        ))}
                    </div>
                  ),
                )}
              </fieldset>

              {readsAgainAfterClearing(parts) ? (
                <p role="note" className="text-sm text-muted">
                  {t("screens.adminArea.clearLibraryPartsDialog.gettingTheseBackMeansReadingEvery")}
                </p>
              ) : null}
            </div>
          </DialogContent>

          <DialogFooter
            dismiss={{ label: t("common.cancel"), onChoose: onClose }}
            confirm={{
              label:
                parts.length === 1
                  ? t("screens.adminArea.clearLibraryPartsDialog.clear1Part")
                  : t("screens.adminArea.clearLibraryPartsDialog.clearParts", {
                      count: parts.length,
                    }),
              onChoose: () => {
                onClear(
                  definition.kind,
                  picked.map((library) => library.id),
                  parts,
                );
              },
              disabled: picked.length === 0 || parts.length === 0,
            }}
          />
        </>
      )}
    </Dialog>
  );
};

ClearLibraryPartsDialog.displayName = "ClearLibraryPartsDialog";

export { ClearLibraryPartsDialog };
