import type { EmojiPickerListEmojiProps } from 'frimousse';
import { useContext } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { useIcon } from '@ValenceLabs/core/components/IconPicker/useIcon';
import { PickerLook } from '@ValenceLabs/core/components/IconPicker/PickerLook';
import { PickedGlyph } from '@ValenceLabs/core/components/IconPicker/components/PickedGlyph/PickedGlyph';

/** One icon or emoji in the picker's grid, drawn as a ghost Button that lights while it's pointed at or reached with the arrow keys, an icon in the chosen colour. */
const PickerCell = ({ emoji, ...rest }: EmojiPickerListEmojiProps) => {
  const look = useContext(PickerLook);
  const Glyph = useIcon(look.kind === 'icons' ? emoji.emoji : null);
  return (
    <Button
      {...rest}
      variant="ghost"
      size="sm"
      morph={false}
      tooltip={false}
      className="[&&.v-btn]:aspect-square [&&.v-btn]:h-auto [&&.v-btn]:w-full [&&.v-btn]:p-0 [&&.v-btn]:rounded-[50%] [&&.v-btn]:[corner-shape:round] [.v-ip-emoji-grid_&&.v-btn]:flex-[0_0_calc((100%-14px)/8)] [.v-ip-emoji-grid_&&.v-btn]:w-auto [.v-ip-emoji-grid_&&.v-btn]:min-w-0 [.v-ip-emoji-grid_&&.v-btn]:h-auto [&&&.v-btn[data-active]]:bg-wash"
      pressed={emoji.emoji === look.chosen}
    >
      {Glyph === undefined ? (
        <span
          className="text-[20px] leading-none [.v-ip-emoji-grid_&]:text-[22px]"
          aria-hidden="true"
        >
          {emoji.emoji}
        </span>
      ) : (
        <PickedGlyph of={Glyph} colour={look.colour} />
      )}
    </Button>
  );
};
PickerCell.displayName = 'PickerCell';

export { PickerCell };
