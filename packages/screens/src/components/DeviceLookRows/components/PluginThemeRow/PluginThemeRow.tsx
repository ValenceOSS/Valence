import { useQuery } from "@tanstack/react-query";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { pluginQueries } from "@ValenceClient/query/pluginQueries";
import { t } from "@ValenceI18n/t";
import type { PluginThemeRowProps } from "@ValenceScreens/components/DeviceLookRows/components/PluginThemeRow/PluginThemeRow.types";

const OWN = "valence";

/**
 * A choice of the colour themes plugins on this server offer, beside Valence's own, kept on this
 * device like the light and dark choice above it once the editor it sits in is saved. Not drawn at
 * all where no plugin offers one.
 *
 * @param choice - The plugin theme chosen so far, written as `plugin/theme`, or nothing.
 * @param onChoose - Told which was chosen, or nothing for Valence's own.
 */
const PluginThemeRow = ({ choice, onChoose }: PluginThemeRowProps) => {
  const asked = useQuery(pluginQueries.contributions());
  const themes = asked.data?.themes ?? [];

  if (themes.length === 0) {
    return null;
  }

  const options = [
    {
      id: OWN,
      label: t("common.valence"),
      detail: t("screens.accountArea.pluginThemeRow.theColoursValenceComesWith"),
    },
    ...themes.map((theme) => ({
      id: `${theme.pluginId}/${theme.id}`,
      label: theme.name,
      detail: t("common.fromPluginName", { pluginName: theme.pluginName }),
    })),
  ];
  const selected = options.some((option) => option.id === choice) ? (choice ?? OWN) : OWN;

  return (
    <ListRow
      title={t("common.colours")}
      description={t("screens.accountArea.pluginThemeRow.aThemeFromAPluginReplaces")}
    >
      <SettingChoice
        label={t("common.colours")}
        options={options}
        selectedId={selected}
        onSelect={(id) => {
          onChoose(id === OWN ? null : id);
        }}
      />
    </ListRow>
  );
};

PluginThemeRow.displayName = "PluginThemeRow";

export { PluginThemeRow };
