import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { describeOptionLabel } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/DefinitionSettingsFields/describeOptionLabel";
import { gatherSettingRows } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/DefinitionSettingsFields/gatherSettingRows";
import { splitSettingLabel } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/DefinitionSettingsFields/splitSettingLabel";
import type { DefinitionSettingsFieldsProps } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/DefinitionSettingsFields/DefinitionSettingsFields.types";
import { t } from "@ValenceI18n/t";

/**
 * The settings a site's definition asks for, a row to each after whatever rows come first: a switch
 * for a box to tick, a choice from a list, or a short field to type in, with what the definition
 * says about each a press away beside its name. Notes about the site as a whole sit quietly beneath.
 * A secret already kept shows as saved rather than as its value, and is only replaced when somebody
 * types a new one.
 *
 * @param settings - What the definition asks for.
 * @param values - What has been given so far.
 * @param secretsSet - The secrets already kept.
 * @param onChange - Told a setting's new value.
 * @param children - Rows to set before the site's own, in the same list.
 */
const DefinitionSettingsFields = ({
  settings,
  values,
  secretsSet,
  onChange,
  children,
}: DefinitionSettingsFieldsProps) => {
  const { rows, general } = gatherSettingRows(settings);

  return (
    <div className="flex flex-col gap-3">
      <List>
        {children}

        {rows.map(({ setting, notes }) => {
          const value = values[setting.name] ?? setting.default;
          const split =
            setting.kind === "checkbox"
              ? splitSettingLabel(setting.label)
              : { title: setting.label, detail: null };
          const isKept = setting.isSecret && secretsSet.includes(setting.name);
          const about = [
            split.detail,
            setting.detail,
            ...notes,
            isKept ? t("screens.indexerDialog.definitionSettingsFields.keptTypeANewOneTo") : null,
          ]
            .filter((line) => line !== null && line !== "")
            .join("\n\n");

          return (
            <ListRow
              key={setting.name}
              title={split.title}
              {...(about === "" ? {} : { info: <SettingInfo name={split.title} detail={about} /> })}
            >
              {setting.kind === "checkbox" ? (
                <Switch
                  label={split.title}
                  hideLabel
                  checked={value === true}
                  onCheckedChange={() => {
                    onChange(setting.name, value !== true);
                  }}
                />
              ) : setting.kind === "select" ? (
                <SettingChoice
                  label={setting.label}
                  options={[
                    ...setting.options.map((option) => ({
                      id: option.value,
                      label: describeOptionLabel(option.label),
                    })),
                    ...(typeof value === "string" &&
                    value !== "" &&
                    !setting.options.some((option) => option.value === value)
                      ? [{ id: value, label: describeOptionLabel(value) }]
                      : []),
                  ]}
                  selectedId={typeof value === "string" ? value : ""}
                  onSelect={(next) => {
                    onChange(setting.name, next);
                  }}
                />
              ) : (
                <Field label={setting.label} hideLabel className="w-56">
                  <Input
                    size="sm"
                    type={setting.kind === "password" || setting.isSecret ? "password" : "text"}
                    value={typeof value === "string" ? value : ""}
                    onValueChange={(next) => {
                      onChange(setting.name, next);
                    }}
                    {...(isKept
                      ? { placeholder: t("screens.indexerDialog.definitionSettingsFields.saved") }
                      : {})}
                    autoComplete="off"
                  />
                </Field>
              )}
            </ListRow>
          );
        })}
      </List>

      {general.map((note) => (
        <p key={note} className="text-xs text-pretty text-muted">
          {note}
        </p>
      ))}
    </div>
  );
};

DefinitionSettingsFields.displayName = "DefinitionSettingsFields";

export { DefinitionSettingsFields };
