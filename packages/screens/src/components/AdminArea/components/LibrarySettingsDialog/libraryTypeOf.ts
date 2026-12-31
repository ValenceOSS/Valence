import { CUSTOM_PRESET } from "@ValenceScreens/components/AddLibraryDialog/CUSTOM_PRESET";
import { LIBRARY_PRESETS } from "@ValenceScreens/components/AddLibraryDialog/LIBRARY_PRESETS";
import type { LibraryKind } from "@ValenceContracts/schemas/Library";

/**
 * Which of the types a library can be added as this one is.
 *
 * @param kind - What it holds.
 * @param flavour - The name of the type it was added as, where it was given one.
 * @returns The type's id, the custom one for a name no built-in type has.
 */
const libraryTypeOf = (kind: LibraryKind, flavour: string | null | undefined): string =>
  LIBRARY_PRESETS.find(
    (preset) => preset.kind === kind && (preset.flavour ?? "") === (flavour ?? ""),
  )?.id ?? CUSTOM_PRESET;

export { libraryTypeOf };
