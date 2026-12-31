import { CUSTOM_PRESET } from "@ValenceScreens/components/AddLibraryDialog/CUSTOM_PRESET";
import { LIBRARY_PRESETS } from "@ValenceScreens/components/AddLibraryDialog/LIBRARY_PRESETS";
import type { ChosenLibraryType } from "@ValenceScreens/components/AdminArea/components/LibrarySettingsDialog/components/LibraryTypeRows/LibraryTypeRows.types";

/**
 * The name a chosen type gives a library.
 *
 * @param chosen - What was chosen.
 * @returns The custom name, the built-in type's own, or nothing where it has none.
 */
const flavourOf = (chosen: ChosenLibraryType): string | null =>
  chosen.type === CUSTOM_PRESET
    ? chosen.typeName.trim() || null
    : (LIBRARY_PRESETS.find((preset) => preset.id === chosen.type)?.flavour ?? null);

export { flavourOf };
