import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";
import { BrandGlyph } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph";
import type { BrandMarkName } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types";

/**
 * A brand's mark as an icon a button or a badge can be handed, where either takes one of the set's
 * own. Made once beside the component that uses it rather than while it draws, so the mark keeps
 * its place as the button changes. It is centred on its shape, since a button's edges show when the
 * gap around it is uneven.
 *
 * @param of - Whose mark it is.
 * @param size - How large to draw it, in pixels at the default text size.
 * @returns The icon.
 */
const brandIcon = (of: BrandMarkName, size = 16): Glyph => {
  const BrandIcon: Glyph = ({ className }) => (
    <BrandGlyph
      of={of}
      size={size}
      centreOn="shape"
      {...(className === undefined ? {} : { className })}
    />
  );

  BrandIcon.displayName = "BrandIcon";

  return BrandIcon;
};

export { brandIcon };
