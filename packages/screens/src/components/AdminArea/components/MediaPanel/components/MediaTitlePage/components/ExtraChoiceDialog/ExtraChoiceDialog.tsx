import { useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { chooseExtra } from "@ValenceClient/admin/chooseExtra";
import { EXTRA_KIND_LABELS, EXTRA_KINDS } from "@ValenceContracts/schemas/Library";
import type { ExtraChoiceDialogProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/ExtraChoiceDialog/ExtraChoiceDialog.types";
import { t } from "@ValenceI18n/t";

const NOT_AN_EXTRA = "none";

const BY_NAME = "names";

const OPTIONS = [
  { id: BY_NAME, label: t("screens.adminArea.extraChoice.asItsNameAndFolderSay") },
  { id: NOT_AN_EXTRA, label: t("screens.adminArea.extraChoice.notAnExtra") },
  ...EXTRA_KINDS.map((kind) => ({ id: kind, label: EXTRA_KIND_LABELS[kind] })),
];

/**
 * Says what a file beside a film is: one of the film's extras, of the kind chosen, or not an extra
 * but a film of its own, whatever its name or folder says, and keeps that through every scan.
 *
 * @param file - The file, or nothing while it is closed.
 * @param title - The film it is beside.
 * @param onClose - Closes it.
 * @param onChanged - Told the job reading the file again.
 */
const ExtraChoiceDialog = ({ file, title, onClose, onChanged }: ExtraChoiceDialogProps) => {
  const [kind, setKind] = useState<string>(BY_NAME);
  const [isBusy, setIsBusy] = useState(false);

  const apply = async () => {
    if (file === null) {
      return;
    }

    const extraKind = EXTRA_KINDS.find((one) => one === kind) ?? null;

    setIsBusy(true);

    const answer = await chooseExtra(file.mediaId, {
      extraKind,
      parentId: extraKind === null ? null : title.mediaId,
      ...(kind === BY_NAME ? { isForgotten: true } : {}),
    });

    setIsBusy(false);

    if (answer.kind === "refused") {
      failed(answer.reason);

      return;
    }

    worked(t("screens.adminArea.episodeNumberDialog.readingItAgain"));
    onChanged(answer.jobId);
    onClose();
  };

  return (
    <Dialog
      label={t("screens.adminArea.extraChoice.whatIsThisFile", { file: file?.name ?? "" })}
      open={file !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>
          {t("screens.adminArea.extraChoice.whatIsThisFile", { file: file?.name ?? "" })}
        </DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div className="flex flex-col gap-4">
          <p className="font-body text-sm text-muted">
            {t("screens.adminArea.extraChoice.keptThroughEveryScan", { title: title.name })}
          </p>
          <Field label={t("screens.adminArea.extraChoice.whatItIs")}>
            <Select
              value={kind}
              onValueChange={(id) => {
                if (id !== null) {
                  setKind(id);
                }
              }}
            >
              {OPTIONS.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </Field>
        </div>
      </DialogContent>
      <DialogFooter
        dismiss={{ label: t("common.cancel"), onChoose: onClose }}
        confirm={{
          label: t("screens.adminArea.fixMatchDialog.apply"),
          loading: isBusy,
          onChoose: () => {
            void apply();
          },
        }}
      />
    </Dialog>
  );
};

ExtraChoiceDialog.displayName = "ExtraChoiceDialog";

export { ExtraChoiceDialog };
