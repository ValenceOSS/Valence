import { cn } from '@ValenceLabs/core/functions/cn';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Popover } from '@ValenceLabs/core/components/Popover/Popover';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { TabPanel } from '@ValenceLabs/core/components/TabPanel/TabPanel';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';
import { PickerGrid } from '@ValenceLabs/core/components/IconPicker/components/PickerGrid/PickerGrid';
import type {
  IconPickerProps,
  PickedIcon,
} from '@ValenceLabs/core/components/IconPicker/IconPicker.types';
import { PickedMark } from '@ValenceLabs/core/components/IconPicker/components/PickedMark/PickedMark';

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
      className={cn(
        'w-[340px]! max-w-[calc(100vw-24px)]! [&_.v-popover-body]:flex! [&_.v-popover-body]:flex-col! [&_.v-popover-body]:min-h-0! [&_.v-popover-body]:overflow-hidden! [&_.v-popover-body]:p-2.5!',
        className,
      )}
      trigger={
        <Button
          variant="secondary"
          className="[&&.v-btn]:size-10 [&&.v-btn]:p-0"
          aria-label={label}
        >
          <PickedMark value={value} />
        </Button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-2.5">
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
          <TabPanel value="icons" className="flex min-h-0 flex-col gap-2.5 pt-2.5">
            <RadioGroup
              look="swatches"
              size="sm"
              label="Colour"
              hideLabel
              className="py-0.5"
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
          <TabPanel value="emoji" className="flex min-h-0 flex-col gap-2.5 pt-2.5">
            <PickerGrid
              kind="emoji"
              colour={colour}
              chosen={chosenKey}
              onPick={(picked) => choose({ kind: 'emoji', emoji: picked })}
            />
          </TabPanel>
        </Tabs>
        {keep === undefined && value === null ? null : (
          <div className="flex flex-wrap gap-2 pt-2.5 [border-block-start:1px_solid_var(--color-border)]">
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

export { IconPicker };
