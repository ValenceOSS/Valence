import { Search } from '@keyline-icons/react';
import { EmojiPicker } from 'frimousse';
import { useState } from 'react';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { iconData } from './iconData';
import { PickerCell } from '@ValenceLabs/core/components/IconPicker/components/PickerCell/PickerCell';
import { PickerGroupName } from '@ValenceLabs/core/components/IconPicker/components/PickerGroupName/PickerGroupName';
import { PickerLook } from '@ValenceLabs/core/components/IconPicker/PickerLook';
import { SkinToneButton } from '@ValenceLabs/core/components/IconPicker/components/SkinToneButton/SkinToneButton';

const PARTS = { Emoji: PickerCell, CategoryHeader: PickerGroupName };

type PickerGridProps = {
  kind: 'icons' | 'emoji';
  colour: string;
  chosen: string | null;
  onPick: (value: string) => void;
};

/** The picker's grid of icons or emoji in named groups, found by searching with our Input, walked with the arrow keys and chosen with Enter, with the emoji's skin tone chosen beside the search. */
const PickerGrid = ({ kind, colour, chosen, onPick }: PickerGridProps) => {
  const [query, setQuery] = useState('');
  const noun = kind === 'icons' ? 'icons' : 'emoji';
  return (
    <PickerLook value={{ kind, colour, chosen }}>
      <EmojiPicker.Root
        key={kind}
        className="v-ip-emojis"
        columns={8}
        {...(kind === 'icons' ? { resolveEmojiData: iconData } : {})}
        onEmojiSelect={({ emoji }) => onPick(emoji)}
      >
        <EmojiPicker.Search
          className="sr-only"
          value={query}
          tabIndex={-1}
          aria-hidden="true"
          readOnly
        />
        <div className="v-ip-searchrow">
          <Input
            size="sm"
            shape="pill"
            icon={Search}
            placeholder={`Search ${noun}`}
            aria-label={`Search ${noun}`}
            value={query}
            onValueChange={setQuery}
            frimousse-search=""
          />
          {kind === 'emoji' ? <SkinToneButton /> : null}
        </div>
        <EmojiPicker.Viewport
          className="v-ip-grid v-ip-emoji-grid"
          tabIndex={0}
          aria-label={kind === 'icons' ? 'Icons' : 'Emoji'}
        >
          <EmojiPicker.Loading className="v-ip-empty">
            <Spinner label={`Loading ${noun}`} size="sm" />
          </EmojiPicker.Loading>
          <EmojiPicker.Empty className="v-ip-empty">
            {({ search }) => `Nothing matches “${search}”.`}
          </EmojiPicker.Empty>
          <EmojiPicker.List components={PARTS} />
        </EmojiPicker.Viewport>
      </EmojiPicker.Root>
    </PickerLook>
  );
};
PickerGrid.displayName = 'PickerGrid';

export { PickerGrid };
