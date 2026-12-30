import type { BrandMarkName } from '@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type IconTileProps = {
  of: Glyph | BrandMarkName;
  colour: string | null;
};

export type { IconTileProps };
