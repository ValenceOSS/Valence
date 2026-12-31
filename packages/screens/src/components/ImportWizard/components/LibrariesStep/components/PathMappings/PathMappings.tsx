import { useEffect, useState } from "react";
import { Plus as PlusIcon, Bin as BinIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import type { PathMapping } from "@ValenceContracts/schemas/MediaImport";
import { t } from "@ValenceI18n/t";
import type { PathMappingsProps } from "@ValenceScreens/components/ImportWizard/components/LibrariesStep/components/PathMappings/PathMappings.types";

/**
 * Where the old server's folders are as Valence sees them, typed as pairs: a folder as the old
 * server names it and the same folder as Valence names it, since two containers rarely mount media
 * at the same path.
 *
 * @param sourceName - What the old server is called.
 * @param mappings - The pairs saved so far.
 * @param isSaving - Whether the pairs are being saved.
 * @param onSave - Told the pairs to save.
 */
const PathMappings = ({ sourceName, mappings, isSaving, onSave }: PathMappingsProps) => {
  const [rows, setRows] = useState<PathMapping[]>([...mappings]);

  useEffect(() => {
    setRows([...mappings]);
  }, [mappings]);

  const change = (index: number, patch: Partial<PathMapping>) => {
    setRows((held) => held.map((row, at) => (at === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {t("screens.importWizard.pathMappings.sourceAndValenceMaySeeTheSameFiles", {
          source: sourceName,
        })}
      </p>

      {rows.map((row, index) => (
        <div key={index} className="flex flex-wrap items-end gap-2">
          <Field
            className="min-w-48 flex-1"
            label={t("screens.importWizard.pathMappings.onSource", { source: sourceName })}
          >
            <Input
              value={row.from}
              placeholder={t("screens.importWizard.pathMappings.sourceFolderExample")}
              onValueChange={(from) => {
                change(index, { from });
              }}
            />
          </Field>

          <Field
            className="min-w-48 flex-1"
            label={t("screens.importWizard.pathMappings.inValence")}
          >
            <Input
              value={row.to}
              placeholder={t("screens.importWizard.pathMappings.valenceFolderExample")}
              onValueChange={(to) => {
                change(index, { to });
              }}
            />
          </Field>

          <Button
            icon={BinIcon}
            label={t("screens.importWizard.pathMappings.removeThisPair")}
            onClick={() => {
              setRows((held) => held.filter((_, at) => at !== index));
            }}
          />
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          icon={PlusIcon}
          onClick={() => {
            setRows((held) => [...held, { from: "", to: "" }]);
          }}
        >
          {t("screens.importWizard.pathMappings.addAFolder")}
        </Button>

        <Button
          variant="secondary"
          loading={isSaving}
          onClick={() => {
            onSave(rows.filter((row) => row.from.trim() !== "" && row.to.trim() !== ""));
          }}
        >
          {t("screens.importWizard.pathMappings.saveAndLookAgain")}
        </Button>
      </div>
    </div>
  );
};

PathMappings.displayName = "PathMappings";

export { PathMappings };
