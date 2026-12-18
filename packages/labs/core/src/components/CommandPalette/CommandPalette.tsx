import { Autocomplete } from '@base-ui/react/autocomplete';
import { Search } from '@keyline-icons/react';
import { useRef, useState } from 'react';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { useHighlightPill } from '@ValenceLabs/core/components/Dropdown/useHighlightPill';
import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import type {
  CommandPaletteGroup,
  CommandPaletteItem,
  CommandPaletteProps,
} from './CommandPalette.types';
import { matches } from './matches';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import './command-palette.css';
import { cn } from '@ValenceLabs/core/functions/cn';
import { dropdownHighlightStyles } from '@ValenceLabs/core/components/Dropdown/dropdownHighlightStyles';
import { dropdownItemStyles } from '@ValenceLabs/core/components/Dropdown/dropdownItemStyles';
import { dropdownPopupStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPopupStyles';

/** A search box over places to go and things to do, in a Dialog that opens at once and is driven from the keyboard, where arrows move through the results, Enter chooses one and Escape closes it. */
const CommandPalette = ({
  label,
  open,
  onOpenChange,
  groups,
  onSelect,
  query,
  onQueryChange,
  placeholder = 'Search',
  emptyLabel = 'Nothing matches that',
  closeKey = 'Esc',
  moveLabel = 'Move',
  chooseLabel = 'Open',
}: CommandPaletteProps) => {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const pill = useRef<HTMLSpanElement | null>(null);
  useHighlightPill(el, pill);
  const choose = (item: CommandPaletteItem) => {
    onSelect(item.id);
    onOpenChange(false);
  };
  const searched = onQueryChange !== undefined;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      instant
      focusFirst
      label={label}
      className="v-palette"
    >
      <Autocomplete.Root
        open
        inline
        items={groups.map((group) => ({ value: group.heading, items: group.items }))}
        autoHighlight="always"
        keepHighlight
        itemToStringValue={(item: CommandPaletteItem) => item.label}
        filter={searched ? null : matches}
        {...(searched ? { value: query ?? '', onValueChange: onQueryChange } : {})}
      >
        <div className="v-dialog-head v-palette-search">
          <Search className="v-palette-glass" aria-hidden="true" />
          <Autocomplete.Input
            className="v-palette-input"
            placeholder={placeholder}
            aria-label={label}
          />
          <Kbd keys={[closeKey]} size="sm" />
        </div>
        <div ref={setEl} className={cn(dropdownPopupStyles(), 'v-palette-list')}>
          <Autocomplete.Empty className="v-palette-empty">{emptyLabel}</Autocomplete.Empty>
          <Autocomplete.List className="v-palette-groups">
            {(group: CommandPaletteGroup & { value: string }) => (
              <Autocomplete.Group key={group.value} items={group.items} className="v-palette-group">
                <Autocomplete.GroupLabel className="v-palette-heading">
                  {group.value}
                </Autocomplete.GroupLabel>
                <Autocomplete.Collection>
                  {(item: CommandPaletteItem) => {
                    const Icon = item.icon;
                    return (
                      <Autocomplete.Item
                        key={item.id}
                        value={item}
                        onClick={() => choose(item)}
                        className={cn(dropdownItemStyles(), 'v-palette-item')}
                      >
                        {Icon === undefined ? null : <Icon aria-hidden="true" />}
                        <span className="v-palette-words">
                          <span className="v-palette-name">{item.label}</span>
                          {item.detail === undefined ? null : (
                            <span className="v-palette-detail">{item.detail}</span>
                          )}
                        </span>
                        {item.shortcut === undefined ? null : (
                          <Kbd keys={item.shortcut} size="sm" />
                        )}
                      </Autocomplete.Item>
                    );
                  }}
                </Autocomplete.Collection>
              </Autocomplete.Group>
            )}
          </Autocomplete.List>
          <span ref={pill} className={dropdownHighlightStyles()} aria-hidden="true" />
        </div>
        <div className="v-dialog-foot v-palette-foot" aria-hidden="true">
          <span>
            <Kbd keys={['↑', '↓']} size="sm" />
            {moveLabel}
          </span>
          <span>
            <Kbd keys={['↵']} size="sm" />
            {chooseLabel}
          </span>
        </div>
      </Autocomplete.Root>
    </Dialog>
  );
};
CommandPalette.displayName = 'CommandPalette';

export { CommandPalette };
