import { ICON_GROUPS } from "@ValenceLabs/core/components/IconPicker/ICON_GROUPS";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";

const iconByName = new Map<string, Glyph>(ICON_GROUPS.flatMap((g) => g.icons));

export { iconByName };
