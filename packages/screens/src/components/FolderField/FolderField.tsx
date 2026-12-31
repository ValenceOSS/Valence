import { useState } from "react";
import { Folder as FolderIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { InputGroup } from "@ValenceLabs/core/components/InputGroup/InputGroup";
import { FolderBrowser } from "@ValenceScreens/components/AdminArea/components/FolderBrowser/FolderBrowser";
import type { FolderFieldProps } from "@ValenceScreens/components/FolderField/FolderField.types";
import { t } from "@ValenceI18n/t";

/**
 * A folder on the server, typed or found: the path in a field with a way to browse the server's
 * folders beside it, which opens beneath the field. The field follows the folders opened, so the
 * path that will be used is always the one shown; cancelling puts back the path from before.
 *
 * @param label - What the folder is for.
 * @param value - The path.
 * @param onValueChange - Told the path whenever it changes, typed or chosen.
 * @param onBlur - Told when the field loses focus.
 * @param placeholder - An example path.
 * @param description - A line more about the folder.
 * @param error - Why the path will not do, where it will not.
 * @param isLabelHidden - Whether the label is only read out, for a field already named beside it.
 */
const FolderField = ({
  label,
  value,
  onValueChange,
  onBlur,
  placeholder,
  description,
  error,
  isLabelHidden = false,
}: FolderFieldProps) => {
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [before, setBefore] = useState("");

  return (
    <div className="flex flex-col gap-3">
      <Field
        label={label}
        hideLabel={isLabelHidden}
        {...(description === undefined ? {} : { description })}
        {...(error === undefined ? {} : { error })}
      >
        <InputGroup>
          <Input
            value={value}
            onValueChange={onValueChange}
            {...(onBlur === undefined ? {} : { onBlur })}
            {...(placeholder === undefined ? {} : { placeholder })}
          />
          {isBrowsing ? null : (
            <Button
              variant="secondary"
              onClick={() => {
                setBefore(value);
                setIsBrowsing(true);
              }}
              icon={FolderIcon}
            >
              {t("screens.adminArea.addLibraryDialog.browse")}
            </Button>
          )}
        </InputGroup>
      </Field>

      {isBrowsing ? (
        <FolderBrowser
          start={value}
          chooseLabel={t("common.done")}
          onBrowse={onValueChange}
          onChoose={(chosen) => {
            onValueChange(chosen);
            setIsBrowsing(false);
          }}
          onCancel={() => {
            onValueChange(before);
            setIsBrowsing(false);
          }}
        />
      ) : null}
    </div>
  );
};

FolderField.displayName = "FolderField";

export { FolderField };
