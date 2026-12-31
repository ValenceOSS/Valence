import { useState } from "react";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Section } from "@ValenceLabs/core/components/Section/Section";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { labelOfField } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/labelOfField";
import type { BulkReplace } from "@ValenceContracts/schemas/BulkTitleEdit";
import type { FindReplaceProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/BulkEditDialog/components/FindReplace/FindReplace.types";
import { t } from "@ValenceI18n/t";

/**
 * The bulk edit dialog's find and replace: words looked for in one field of every title chosen and
 * replaced with others, or taken out where nothing is given to put in their place.
 *
 * @param fields - The fields it can look in.
 * @param kind - What kind of title is being edited, which names the fields.
 * @param replace - The replacing asked for, or nothing.
 * @param onReplace - Told what is now asked, or nothing once the words to find are emptied.
 */
const FindReplace = ({ fields, kind, replace, onReplace }: FindReplaceProps) => {
  const [field, setField] = useState<BulkReplace["field"]>(fields[0] ?? "overview");
  const [find, setFind] = useState("");
  const [put, setPut] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const tell = (
    next: Partial<{ field: BulkReplace["field"]; find: string; with: string; matchCase: boolean }>,
  ) => {
    const asked = { field, find, with: put, matchCase, ...next };

    onReplace(asked.find === "" ? null : asked);
  };

  return (
    <Section title={t("screens.adminArea.findAndReplace.findAndReplace")}>
      <p className="font-body text-[13px] text-muted">
        {t("screens.adminArea.findAndReplace.inAListOnlyWholeWords")}
      </p>
      <div className="grid items-end gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
        <Field label={t("screens.adminArea.findAndReplace.inWhichField")}>
          <Select
            value={replace?.field ?? field}
            onValueChange={(id) => {
              if (id !== null) {
                ((id) => {
                  const chosen = fields.find((one) => one === id);

                  if (chosen !== undefined) {
                    setField(chosen);
                    tell({ field: chosen });
                  }
                })(id);
              }
            }}
          >
            {fields
              .map((one) => ({ id: one, label: labelOfField(one, kind) }))
              .map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
          </Select>
        </Field>
        <Field label={t("screens.adminArea.findAndReplace.find")}>
          <Input
            value={find}
            onValueChange={(typed) => {
              setFind(typed);
              tell({ find: typed });
            }}
          />
        </Field>
        <Field label={t("screens.adminArea.findAndReplace.replaceWith")}>
          <Input
            value={put}
            onValueChange={(typed) => {
              setPut(typed);
              tell({ with: typed });
            }}
          />
        </Field>
        <Checkbox
          label={t("screens.adminArea.findAndReplace.matchCase")}
          checked={matchCase}
          onCheckedChange={(checked) => {
            setMatchCase(checked);
            tell({ matchCase: checked });
          }}
          className="pb-2 text-sm"
        />
      </div>
    </Section>
  );
};

FindReplace.displayName = "FindReplace";

export { FindReplace };
