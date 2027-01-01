import { BookOpen as BookOpenIcon } from "@keyline-icons/react";
import { BookOpen as BookOpenFilledIcon } from "@keyline-icons/react/fill";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";

/**
 * The open book of the docs with its right page solid, which turns over the spine to lie solid on
 * the left when the button around it is pointed at, and turns back when the pointer leaves, from
 * wherever it had got to. Whoever asked for stillness sees the book hold still.
 */
const DocsGlyph = () => (
  <span aria-hidden className="relative inline-block size-4 shrink-0 [&_svg]:block">
    <Icon of={BookOpenIcon} size={16} />
    <span className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.77,0,0.175,1)] origin-[51.042%_50%] [clip-path:inset(0_0_0_54.167%)] [transform:perspective(24px)_rotateY(0deg)] motion-safe:group-hover:[transform:perspective(24px)_rotateY(-180deg)]">
      <Icon of={BookOpenFilledIcon} size={16} />
    </span>
  </span>
);

DocsGlyph.displayName = "DocsGlyph";

export { DocsGlyph };
