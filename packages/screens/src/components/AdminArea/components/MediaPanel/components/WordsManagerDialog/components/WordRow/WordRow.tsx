import { useState } from "react";
import { X as XIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { WordRowProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/WordsManagerDialog/components/WordRow/WordRow.types";
import { t } from "@ValenceI18n/t";

/**
 * One genre or tag of a library in the genres and tags dialog: its name, edited in place and renamed
 * on every title when asked, how many titles carry it, and a way to take it off them all.
 *
 * @param word - The genre or tag.
 * @param count - How many titles carry it.
 * @param isBusy - Whether a change to it is being saved.
 * @param onRename - Told the new name it is to have.
 * @param onRemove - Told it is to be taken off every title.
 */
const WordRow = ({ word, count, isBusy, onRename, onRemove }: WordRowProps) => {
  const [name, setName] = useState(word);
  const isRenamed = name.trim() !== "" && name.trim() !== word;
  const rename = () => {
    if (isRenamed) {
      onRename(name.trim());
    }
  };

  return (
    <li className="flex items-center gap-2 py-1.5">
      <Field
        label={t("screens.adminArea.wordsManager.renameWord", { word })}
        hideLabel
        className="min-w-0 flex-1"
      >
        <Input
          size="sm"
          value={name}
          onValueChange={setName}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              rename();
            }
          }}
        />
      </Field>
      <span className="w-20 shrink-0 text-end font-body text-xs tabular-nums text-muted">
        {t("common.count.titles", { count })}
      </span>
      <Button variant="secondary" size="sm" disabled={!isRenamed} loading={isBusy} onClick={rename}>
        {t("common.rename")}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        label={t("screens.adminArea.wordsManager.removeWordFromEveryTitle", { word })}
        disabled={isBusy}
        onClick={onRemove}
        icon={XIcon}
      ></Button>
    </li>
  );
};

WordRow.displayName = "WordRow";

export { WordRow };
