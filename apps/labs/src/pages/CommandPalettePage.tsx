import { Download, Film, Moon, Plus, Search, Server, Settings, Tv, Users } from '@keyline-icons/react';
import { useEffect, useState } from 'react';
import { Demo, Row, Section } from '../lab/Demo';
import { Button } from '../ui/Button/Button';
import { CommandPalette } from '../ui/CommandPalette/CommandPalette';
import type { CommandPaletteGroup } from '../ui/CommandPalette/CommandPalette.types';

const GROUPS: readonly CommandPaletteGroup[] = [
  {
    heading: 'Go to',
    items: [
      { id: 'films', label: 'Films', detail: '1,284 titles', icon: Film, shortcut: ['G', 'F'] },
      { id: 'shows', label: 'Shows', detail: '312 series', icon: Tv, shortcut: ['G', 'S'] },
      { id: 'people', label: 'People', detail: 'Who can use this server', icon: Users },
      { id: 'servers', label: 'Servers', detail: 'Home, Cabin, Mum’s server', icon: Server },
      { id: 'settings', label: 'Settings', icon: Settings, shortcut: ['mod', ','] },
    ],
  },
  {
    heading: 'Titles',
    items: [
      { id: 'arrival', label: 'Arrival', detail: '2016 · Denis Villeneuve', icon: Film },
      { id: 'dune-2', label: 'Dune: Part Two', detail: '2024 · Denis Villeneuve', icon: Film },
      { id: 'severance', label: 'Severance', detail: 'Series · 3 seasons', icon: Tv },
      { id: 'sicario', label: 'Sicario', detail: '2015 · Denis Villeneuve', icon: Film },
    ],
  },
  {
    heading: 'Do',
    items: [
      { id: 'add-library', label: 'Add a library', icon: Plus },
      { id: 'downloads', label: 'Show downloads', icon: Download },
      { id: 'theme', label: 'Switch to light mode', icon: Moon, shortcut: ['mod', 'shift', 'L'] },
    ],
  },
];

const PaletteDemo = () => {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((was) => !was);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const name = GROUPS.flatMap((g) => g.items).find((i) => i.id === chosen)?.label;
  return (
    <Row>
      <Button variant="secondary" icon={Search} label="Search" shortcut={['mod', 'K']} onClick={() => setOpen(true)}>Search</Button>
      <span className="cp-chosen">{name === undefined ? 'Nothing chosen yet' : `Chose ${name}`}</span>
      <CommandPalette label="Search Valence" open={open} onOpenChange={setOpen} groups={GROUPS} onSelect={setChosen} placeholder="Search titles, places and actions" />
    </Row>
  );
};

const CommandPalettePage = () => (
  <Section title="CommandPalette" note="CommandPalette replaces CommandPalette, moving it from cmdk onto Base UI's Autocomplete, its list held open inside a Dialog. It opens at once with no animation, since it's reached for from the keyboard many times a day, and sits high on the screen so it doesn't jump as the results shrink. The first result is always highlighted, so Enter chooses straight away; the arrows move a highlight that slides between results as it does in menus. Typing filters by every word in a result's name or detail, or the caller can search for itself with query and onQueryChange. Results can carry an icon, a line of detail and their own shortcut.">
    <Demo title="Press ⌘K, or the button" wide><PaletteDemo /></Demo>
  </Section>
);
CommandPalettePage.displayName = 'CommandPalettePage';

export { CommandPalettePage };
