import { Plus as PlusIcon } from "@keyline-icons/react";
import { Bin as BinFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { ArrPathMappingsFormProps } from "@ValenceScreens/components/ImportWizard/components/ArrImportStep/components/ArrPathMappingsForm/ArrPathMappingsForm.types";
import { t } from "@ValenceI18n/t";

/**
 * Where the apps' folders are as Valence sees them: each a folder as Radarr, Sonarr or Lidarr
 * writes it beside the same folder as Valence does, for matching root folders to libraries and
 * download folders to Valence's own.
 *
 * @param mappings - The mappings.
 * @param isDisabled - Whether they are locked while the setup is read or brought in.
 * @param onChange - Called with the mappings as changed.
 */
const ArrPathMappingsForm = ({ mappings, isDisabled, onChange }: ArrPathMappingsFormProps) => (
  <div className="flex flex-col gap-2">
    {mappings.map((mapping, index) => (
      <div key={index} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Field label={t("screens.importWizard.arrImportStep.folderAsTheAppsSeeIt")}>
          <Input
            placeholder="/movies"
            value={mapping.from}
            disabled={isDisabled}
            onValueChange={(from) => {
              onChange(mappings.map((one, at) => (at === index ? { ...one, from } : one)));
            }}
          />
        </Field>
        <Field label={t("screens.importWizard.arrImportStep.sameFolderAsValenceSeesIt")}>
          <Input
            placeholder="/media/Films"
            value={mapping.to}
            disabled={isDisabled}
            onValueChange={(to) => {
              onChange(mappings.map((one, at) => (at === index ? { ...one, to } : one)));
            }}
          />
        </Field>
        <Button
          icon={BinFilledIcon}
          label={t("screens.importWizard.arrImportStep.removeThisMapping")}
          disabled={isDisabled}
          onClick={() => {
            onChange(mappings.filter((_, at) => at !== index));
          }}
        />
      </div>
    ))}

    <Button
      variant="secondary"
      icon={PlusIcon}
      className="self-start"
      disabled={isDisabled}
      onClick={() => {
        onChange([...mappings, { from: "", to: "" }]);
      }}
    >
      {t("screens.importWizard.arrImportStep.addAMapping")}
    </Button>
  </div>
);

ArrPathMappingsForm.displayName = "ArrPathMappingsForm";

export { ArrPathMappingsForm };
