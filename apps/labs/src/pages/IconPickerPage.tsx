import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { IconPicker } from '@ValenceLabs/core/components/IconPicker/components/IconPicker/IconPicker';
import type { PickedIcon } from '@ValenceLabs/core/components/IconPicker/IconPicker.types';

const DEFAULT: PickedIcon = { kind: 'icon', name: 'film', colour: 'var(--color-periwinkle)' };

/** A library's name with the icon chosen for it, as on a library's settings. */
const LibraryMark = () => {
  const [icon, setIcon] = useState<PickedIcon | null>({
    kind: 'icon',
    name: 'popcorn',
    colour: 'var(--color-coral)',
  });
  return (
    <List>
      <ListRow title="Films" description="Shown in the sidebar and on the home screen.">
        <IconPicker
          label="Icon for Films"
          value={icon}
          onValueChange={setIcon}
          keep={{ label: 'Use the default icon', value: DEFAULT }}
        />
      </ListRow>
    </List>
  );
};
LibraryMark.displayName = 'LibraryMark';

const IconPickerPage = () => (
  <Section
    title="IconPicker"
    note="It picks an icon in a colour, or an emoji, to mark something you've made, such as a library or a collection. The swatch opens a panel with a tab for icons and one for emoji. Icons take one of a row of colours, and the grid shows them in that colour as you choose. A search narrows either set by name, and the grid is in named groups. The grid is one tab stop, walked with the arrow keys, Home and End, and each cell says its name. Below sit a way back to the default and a way to remove the icon."
  >
    <Demo title="A library's icon" wide>
      <LibraryMark />
    </Demo>
  </Section>
);
IconPickerPage.displayName = 'IconPickerPage';

export { IconPickerPage };
