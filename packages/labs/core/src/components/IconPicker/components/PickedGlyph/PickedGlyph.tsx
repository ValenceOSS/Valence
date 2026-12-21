import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

/** Draws one picked icon in the colour it was given. */
const PickedGlyph = ({ of: Of, colour }: { of: Glyph; colour: string }) => (
  <Of className="size-5" style={{ color: colour }} aria-hidden="true" />
);

PickedGlyph.displayName = 'PickedGlyph';

export { PickedGlyph };
