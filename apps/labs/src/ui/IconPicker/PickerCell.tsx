import type { EmojiPickerListEmojiProps } from 'frimousse';
import { useContext } from 'react';
import { Button } from '../Button/Button';
import { useIcon } from './useIcon';
import { PickerLook } from './PickerLook';

/** One icon or emoji in the picker's grid, drawn as a ghost Button that lights while it's pointed at or reached with the arrow keys, an icon in the chosen colour. */
const PickerCell = ({ emoji, ...rest }: EmojiPickerListEmojiProps) => {
  const look = useContext(PickerLook);
  const Glyph = useIcon(look.kind === 'icons' ? emoji.emoji : null);
  return (
    <Button {...rest} variant="ghost" size="sm" morph={false} tooltip={false} className="v-ip-cell" pressed={emoji.emoji === look.chosen}>
      {Glyph === undefined ? <span className="v-ip-emoji" aria-hidden="true">{emoji.emoji}</span> : <Glyph className="v-ip-glyph" style={{ color: look.colour }} aria-hidden="true" />}
    </Button>
  );
};
PickerCell.displayName = 'PickerCell';

export { PickerCell };
