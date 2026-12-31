import { useState } from "react";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { Form } from "@ValenceLabs/core/components/Form/Form";

import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { changeLiveGuide } from "@ValenceClient/live/changeLiveGuide";
import { GuideAddressesSchema } from "@ValenceContracts/schemas/LiveTv";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { GuideSuggestions } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/GuideSuggestions/GuideSuggestions";
import { t } from "@ValenceI18n/t";
import type { LiveGuideDialogProps } from "@ValenceScreens/components/AdminArea/components/LiveTvPanel/components/LiveGuideDialog/LiveGuideDialog.types";

/**
 * Changes the programme guides a live TV source reads what is on from — one address or several,
 * the free ones a click away — and reads the source again with them.
 *
 * @param source - The source, or nothing while the dialog is lowered.
 * @param onClose - Told to lower it.
 * @param onChanged - Told once the guides are changed.
 */
const LiveGuideDialog = ({ source, onClose, onChanged }: LiveGuideDialogProps) => {
  const [guides, setGuides] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (source !== null && editing !== source.id) {
    setEditing(source.id);
    setGuides(source.guideUrl ?? "");
    setProblem(null);
  }

  const save = () => {
    const parsed = GuideAddressesSchema.safeParse(guides);

    if (source === null || !parsed.success) {
      setProblem(t("screens.adminArea.liveTvPanel.thoseAreNotAllAddresses"));

      return;
    }

    setIsSaving(true);

    void changeLiveGuide(source.id, parsed.data)
      .then((sent) => {
        if (
          tellOutcome(
            t("screens.adminArea.liveTvPanel.readNameCountChannels", {
              name: source.name,
              count: String(sent.value?.channelCount ?? 0),
            }),
            failureOfRefusal(sent.refusal),
          )
        ) {
          onChanged();
          onClose();
        }
      })
      .finally(() => {
        setIsSaving(false);
      });
  };

  return (
    <Dialog
      label={t("screens.adminArea.liveTvPanel.guideAddresses")}
      open={source !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogHeader compact close closeLabel={t("common.close")}>
        <DialogTitle>{t("screens.adminArea.liveTvPanel.guideAddresses")}</DialogTitle>
      </DialogHeader>

      <Form
        aria-label={t("screens.adminArea.liveTvPanel.guideAddresses")}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="flex min-h-0 max-w-none flex-1 flex-col"
      >
        <DialogContent>
          <div className="flex flex-col gap-4">
            <Field
              label={t("screens.adminArea.liveTvPanel.guideAddresses")}
              description={t("screens.adminArea.liveTvPanel.oneOrMoreXmltvGuides")}
            >
              <Input value={guides} onValueChange={setGuides} />
            </Field>
            <GuideSuggestions
              chosen={guides}
              onAdd={(address) => {
                setGuides((was) => `${was.trim()} ${address}`.trim());
              }}
            />
            {problem === null ? null : (
              <p role="alert" className="text-sm text-error">
                {problem}
              </p>
            )}
          </div>
        </DialogContent>

        <DialogFooter
          dismiss={{ label: t("common.cancel"), onChoose: onClose }}
          confirm={{ label: t("common.save"), submit: true, loading: isSaving }}
        />
      </Form>
    </Dialog>
  );
};

LiveGuideDialog.displayName = "LiveGuideDialog";

export { LiveGuideDialog };
