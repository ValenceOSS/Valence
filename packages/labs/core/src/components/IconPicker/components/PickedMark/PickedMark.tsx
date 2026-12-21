import { useIcon } from '@ValenceLabs/core/components/IconPicker/useIcon';
import type { PickedIcon } from '@ValenceLabs/core/components/IconPicker/IconPicker.types';
import { PickedGlyph } from '@ValenceLabs/core/components/IconPicker/components/PickedGlyph/PickedGlyph';

/** Draws a chosen icon in its colour, or a chosen emoji, at the size of the box it sits in. */
const PickedMark = ({ value }: { value: PickedIcon | null }) => {
  const Glyph = useIcon(value?.kind === 'icon' ? value.name : null);
  if (value === null)
    return (
      <span
        className="size-[18px] rounded-[6px] [border:1.5px_dashed_color-mix(in_oklab,var(--color-text)_40%,transparent)]"
        aria-hidden="true"
      />
    );
  if (value.kind === 'emoji')
    return (
      <span
        className="text-[20px] leading-none [.v-ip-emoji-grid_&]:text-[22px]"
        aria-hidden="true"
      >
        {value.emoji}
      </span>
    );
  return Glyph === undefined ? null : <PickedGlyph of={Glyph} colour={value.colour} />;
};
PickedMark.displayName = 'PickedMark';

export { PickedMark };
