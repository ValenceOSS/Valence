import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { isEpisodicKind } from "@ValenceContracts/functions/isEpisodicKind";
import { mayBecomeKind } from "@ValenceContracts/functions/mayBecomeKind";
import { SELECTABLE_LIBRARY_KINDS } from "@ValenceContracts/schemas/Library";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { SettingInfo } from "@ValenceScreens/components/SettingInfo/SettingInfo";
import { SettingChoice } from "@ValenceScreens/components/SettingChoice/SettingChoice";
import { CUSTOM_PRESET } from "@ValenceScreens/components/AddLibraryDialog/CUSTOM_PRESET";
import { LIBRARY_PRESETS } from "@ValenceScreens/components/AddLibraryDialog/LIBRARY_PRESETS";
import { LIBRARY_KIND_NAMES } from "@ValenceScreens/components/AdminArea/LIBRARY_KIND_NAMES";
import type { LibraryTypeRowsProps } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LibraryTypeRows/LibraryTypeRows.types";
import { t } from "@ValenceI18n/t";

/**
 * The rows of a library's settings that choose its type, offering only the types that read the same
 * files as it holds now, with a name and what it is based on for a type of your own.
 *
 * @param held - What the library holds now, as saved.
 * @param chosen - What is chosen in the dialog.
 * @param onChange - Told what was chosen.
 */
const LibraryTypeRows = ({ held, chosen, onChange }: LibraryTypeRowsProps) => {
  const basedOn = SELECTABLE_LIBRARY_KINDS.filter((kind) => mayBecomeKind(held, kind));
  const offered = t("screens.adminArea.librarySettingsDialog.onlyTypesThatReadTheSameFiles");
  const detail = isBookKind(held)
    ? `${offered} ${t("screens.adminArea.librarySettingsDialog.audiobookLibrariesAreListenedTo")}`
    : isEpisodicKind(chosen.kind)
      ? `${offered} ${t("screens.adminArea.librarySettingsDialog.animeLibrariesKeepJapaneseAnimation")}`
      : offered;

  return (
    <>
      <ListRow
        title={t("screens.adminArea.addLibraryDialog.type")}
        info={<SettingInfo name={t("screens.adminArea.addLibraryDialog.type")} detail={detail} />}
      >
        <SettingChoice
          label={t("screens.adminArea.addLibraryDialog.type")}
          selectedId={chosen.type}
          onSelect={(type) => {
            const preset = LIBRARY_PRESETS.find((one) => one.id === type);

            onChange({ ...chosen, type, kind: preset?.kind ?? chosen.kind });
          }}
          options={[
            ...LIBRARY_PRESETS.filter((preset) => mayBecomeKind(held, preset.kind)).map(
              ({ id, label }) => ({ id, label }),
            ),
            { id: CUSTOM_PRESET, label: t("screens.adminArea.addLibraryDialog.custom") },
          ]}
        />
      </ListRow>

      {chosen.type === CUSTOM_PRESET ? (
        <>
          <ListRow title={t("screens.adminArea.addLibraryDialog.typeName")}>
            <Input
              aria-label={t("screens.adminArea.addLibraryDialog.typeName")}
              value={chosen.typeName}
              maxLength={40}
              className="w-56 max-w-full"
              placeholder={t("screens.adminArea.addLibraryDialog.documentaries")}
              onChange={(event) => {
                onChange({ ...chosen, typeName: event.target.value });
              }}
            />
          </ListRow>
          {basedOn.length < 2 ? null : (
            <ListRow title={t("screens.adminArea.addLibraryDialog.readsLike")}>
              <SettingChoice
                label={t("screens.adminArea.addLibraryDialog.readsLike")}
                selectedId={chosen.kind}
                onSelect={(picked) => {
                  onChange({
                    ...chosen,
                    kind: basedOn.find((kind) => kind === picked) ?? chosen.kind,
                  });
                }}
                options={basedOn.map((kind) => ({
                  id: kind,
                  label: LIBRARY_KIND_NAMES[kind].label,
                }))}
              />
            </ListRow>
          )}
        </>
      ) : null}
    </>
  );
};

LibraryTypeRows.displayName = "LibraryTypeRows";

export { LibraryTypeRows };
