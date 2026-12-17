import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Popover } from '@ValenceLabs/core/components/Popover/Popover';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { TabPanel } from '@ValenceLabs/core/components/TabPanel/TabPanel';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';
import { useIcon } from './useIcon';
import { PickerGrid } from '@ValenceLabs/core/components/IconPicker/components/PickerGrid/PickerGrid';
import type { IconPickerProps, PickedIcon } from './IconPicker.types';
import './icon-picker.css';
import { PickedGlyph } from '@ValenceLabs/core/components/IconPicker/components/PickedGlyph/PickedGlyph';

const COLOURS = [
  { name: 'Slate', value: 'var(--color-muted)' },
  { name: 'Periwinkle', value: 'var(--color-periwinkle)' },
  { name: 'Teal', value: 'var(--color-inbound)' },
  { name: 'Mint', value: 'var(--color-mint)' },
  { name: 'Lemon', value: 'var(--color-lemon)' },
  { name: 'Peach', value: 'var(--color-peach)' },
  { name: 'Coral', value: 'var(--color-coral)' },
  { name: 'Pink', value: 'var(--color-outbound)' },
] as const;

/** Draws a chosen icon in its colour, or a chosen emoji, at the size of the box it sits in. */
const PickedMark = ({ value }: { value: PickedIcon | null }) => {
  const Glyph = useIcon(value?.kind === 'icon' ? value.name : null);
  if (value === null) return <span className="v-ip-none" aria-hidden="true" />;
  if (value.kind === 'emoji')
    return (
      <span className="v-ip-emoji" aria-hidden="true">
        {value.emoji}
      </span>
    );
  return Glyph === undefined ? null : <PickedGlyph of={Glyph} colour={value.colour} />;
};
PickedMark.displayName = 'PickedMark';

/** Picks an icon in a colour, or an emoji, to mark something such as a library: a panel with a tab for each, the icons in a colour from a row of swatches, the emoji every one there is from frimousse, both searched, grouped and walked with the arrow keys by frimousse. */
const IconPicker = ({
  label,
  value,
  onValueChange,
  colours = COLOURS,
  keep,
  removeLabel = 'Remove icon',
  className,
}: IconPickerProps) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'icons' | 'emoji'>(value?.kind === 'emoji' ? 'emoji' : 'icons');
  const [colour, setColour] = useState(
    value?.kind === 'icon' ? value.colour : (colours[1]?.value ?? 'currentColor'),
  );
  const chosenKey = value === null ? null : value.kind === 'icon' ? value.name : value.emoji;
  const choose = (pick: PickedIcon) => {
    onValueChange(pick);
    setOpen(false);
  };
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label={label}
      align="start"
      className={['v-ip', className].filter(Boolean).join(' ')}
      trigger={
        <Button variant="secondary" className="v-ip-trigger" aria-label={label}>
          <PickedMark value={value} />
        </Button>
      }
    >
      <div className="v-ip-panel">
        <Tabs
          value={tab}
          onValueChange={(next) => {
            if (next === 'icons' || next === 'emoji') setTab(next);
          }}
        >
          <TabList label="Icons or emoji" look="segmented" size="sm" fill>
            <Tab value="icons">Icons</Tab>
            <Tab value="emoji">Emoji</Tab>
          </TabList>
          <TabPanel value="icons" className="v-ip-tab">
            <RadioGroup
              look="swatches"
              size="sm"
              label="Colour"
              hideLabel
              className="v-ip-colours"
              value={colour}
              onValueChange={setColour}
            >
              {colours.map((c) => (
                <Radio key={c.value} value={c.value} label={c.name} colour={c.value} />
              ))}
            </RadioGroup>
            <PickerGrid
              kind="icons"
              colour={colour}
              chosen={chosenKey}
              onPick={(picked) => choose({ kind: 'icon', name: picked, colour })}
            />
          </TabPanel>
          <TabPanel value="emoji" className="v-ip-tab">
            <PickerGrid
              kind="emoji"
              colour={colour}
              chosen={chosenKey}
              onPick={(picked) => choose({ kind: 'emoji', emoji: picked })}
            />
          </TabPanel>
        </Tabs>
        {keep === undefined && value === null ? null : (
          <div className="v-ip-foot">
            {keep === undefined ? null : (
              <Button variant="secondary" size="sm" onClick={() => choose(keep.value)}>
                {keep.label}
              </Button>
            )}
            {value === null ? null : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onValueChange(null);
                  setOpen(false);
                }}
              >
                {removeLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </Popover>
  );
};
IconPicker.displayName = 'IconPicker';

export { IconPicker, PickedMark };
