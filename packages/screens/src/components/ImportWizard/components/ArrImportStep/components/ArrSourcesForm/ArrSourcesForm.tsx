import { Plus as PlusIcon } from "@keyline-icons/react";
import { Bin as BinFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { ARR_IMPORT_SOURCE_NAMES } from "@ValenceContracts/constants/ARR_IMPORT_SOURCE_NAMES";
import { ARR_IMPORT_SOURCE_KINDS } from "@ValenceContracts/schemas/ArrImport";
import { t } from "@ValenceI18n/t";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import type { ArrSourcesFormProps } from "@ValenceScreens/components/ImportWizard/components/ArrImportStep/components/ArrSourcesForm/ArrSourcesForm.types";

const USUAL_ADDRESSES = {
  radarr: "http://radarr:7878",
  sonarr: "http://sonarr:8989",
  lidarr: "http://lidarr:8686",
  prowlarr: "http://prowlarr:9696",
  overseerr: "http://overseerr:5055",
  jellyseerr: "http://jellyseerr:5055",
} as const;

const SEERR_KINDS = [
  { id: "overseerr", label: ARR_IMPORT_SOURCE_NAMES.overseerr },
  { id: "jellyseerr", label: ARR_IMPORT_SOURCE_NAMES.jellyseerr },
] as const;

/**
 * The apps a setup is brought in from, one row each: where it answers and its API key, Overseerr
 * or Jellyseerr told apart by a switch, more of any kind added from a menu — a second Radarr for
 * 4K, say — and any row past the first of its kind removable.
 *
 * @param rows - The apps.
 * @param isDisabled - Whether the rows are locked while the setup is read or brought in.
 * @param onChange - Called with what changed in a row.
 * @param onAdd - Called to add a row of a kind.
 * @param onRemove - Called to remove a row.
 */
const ArrSourcesForm = ({ rows, isDisabled, onChange, onAdd, onRemove }: ArrSourcesFormProps) => (
  <div className="flex flex-col gap-4">
    {rows.map((row, index) => {
      const name = ARR_IMPORT_SOURCE_NAMES[row.kind];
      const isSeerr = row.kind === "overseerr" || row.kind === "jellyseerr";
      const isExtra = rows.findIndex((other) => other.kind === row.kind) !== index;

      return (
        <div key={row.id} className="flex flex-col gap-3 rounded-lg border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {isSeerr ? (
              <ToggleGroup
                label={t("screens.importWizard.arrImportStep.whichRequestApp")}
                value={row.kind}
                disabled={isDisabled}
                onValueChange={(kind) => {
                  onChange(row.id, { kind: kind === "jellyseerr" ? "jellyseerr" : "overseerr" });
                }}
              >
                {SEERR_KINDS.map((one) => (
                  <Toggle key={one.id} value={one.id}>
                    {one.label}
                  </Toggle>
                ))}
              </ToggleGroup>
            ) : (
              <span className="text-sm font-medium text-text">{name}</span>
            )}

            {isExtra ? (
              <Button
                icon={BinFilledIcon}
                disabled={isDisabled}
                onClick={() => {
                  onRemove(row.id);
                }}
              >
                {t("common.forgetName", { name })}
              </Button>
            ) : null}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={t("screens.importWizard.arrImportStep.nameAddress", { name })}>
              <Input
                type="url"
                autoComplete="url"
                placeholder={USUAL_ADDRESSES[row.kind]}
                value={row.url}
                disabled={isDisabled}
                onValueChange={(url) => {
                  onChange(row.id, { url });
                }}
              />
            </Field>
            <Field label={t("screens.importWizard.arrImportStep.nameApiKey", { name })}>
              <Input
                type="password"
                autoComplete="new-password"
                value={row.apiKey}
                disabled={isDisabled}
                onValueChange={(apiKey) => {
                  onChange(row.id, { apiKey });
                }}
              />
            </Field>
          </div>
        </div>
      );
    })}

    <GroupedMenu
      label={t("screens.importWizard.arrImportStep.addAnotherApp")}
      icon={PlusIcon}
      variant="secondary"
      align="start"
      disabled={isDisabled}
      className="self-start"
      groups={[
        {
          items: ARR_IMPORT_SOURCE_KINDS.filter((kind) => kind !== "jellyseerr").map((kind) => ({
            id: kind,
            label: ARR_IMPORT_SOURCE_NAMES[kind],
            onChoose: () => {
              onAdd(kind);
            },
          })),
        },
      ]}
    >
      {t("screens.importWizard.arrImportStep.addAnotherApp")}
    </GroupedMenu>
  </div>
);

ArrSourcesForm.displayName = "ArrSourcesForm";

export { ArrSourcesForm };
