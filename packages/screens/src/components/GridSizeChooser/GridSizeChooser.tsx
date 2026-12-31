import {
  Grid2x2 as Grid2x2Icon,
  Grid3x3 as Grid3x3Icon,
  Square as SquareIcon,
} from "@keyline-icons/react";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import type { MediaGridSize } from "@ValenceScreens/components/MediaGrid/MediaGrid.types";
import type { GridSizeChooserProps } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser.types";
import { t } from "@ValenceI18n/t";

const SIZES: readonly {
  id: MediaGridSize;
  label: string;
  glyph: Glyph;
}[] = [
  { id: "small", label: t("screens.gridSizeChooser.smallCardsMoreOfThem"), glyph: Grid3x3Icon },
  { id: "medium", label: t("screens.gridSizeChooser.mediumCards"), glyph: Grid2x2Icon },
  { id: "large", label: t("screens.gridSizeChooser.largeCardsFewerOfThem"), glyph: SquareIcon },
];

/**
 * Chooses how large the cards on a page are, as three presses rather than a menu — this is a setting
 * somebody adjusts by looking, and a menu makes that two presses each way while covering the thing
 * being judged.
 *
 * @param value - The size in force.
 * @param onValueChange - Told which size was chosen.
 * @param className - Extra classes for the caller's own layout.
 */
const GridSizeChooser = ({ value, onValueChange, className }: GridSizeChooserProps) => (
  <ToggleGroup
    label={t("screens.gridSizeChooser.howLargeTheCardsAre")}
    size="sm"
    value={value}
    onValueChange={(chosen) => {
      const size = SIZES.find((one) => one.id === chosen);

      if (size !== undefined) {
        onValueChange(size.id);
      }
    }}
    className={className}
  >
    {SIZES.map(({ id, label, glyph }) => (
      <Toggle key={id} value={id} icon={glyph} label={label} />
    ))}
  </ToggleGroup>
);

GridSizeChooser.displayName = "GridSizeChooser";

export { GridSizeChooser };
