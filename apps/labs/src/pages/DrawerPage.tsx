import { ListMusic, SlidersHorizontal } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Drawer } from '@ValenceLabs/core/components/Drawer/Drawer';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';

const QUEUE = [
  { title: 'Nightcall', artist: 'Kavinsky', length: '4:18' },
  { title: 'A Real Hero', artist: 'College & Electric Youth', length: '4:28' },
  { title: 'Tick of the Clock', artist: 'Chromatics', length: '4:49' },
  { title: 'Under Your Spell', artist: 'Desire', length: '5:00' },
  { title: 'Oh My Love', artist: 'Riz Ortolani', length: '3:46' },
  { title: 'Rubber Head', artist: 'Cliff Martinez', length: '3:21' },
  { title: 'Hammer', artist: 'Cliff Martinez', length: '5:58' },
  { title: 'Bride of Deluxe', artist: 'Cliff Martinez', length: '2:55' },
  { title: 'Wrong Floor', artist: 'Cliff Martinez', length: '2:36' },
  { title: 'Skull Crushing', artist: 'Cliff Martinez', length: '2:14' },
  { title: 'My Name on a Car', artist: 'Cliff Martinez', length: '2:53' },
  { title: 'They Broke His Neck', artist: 'Cliff Martinez', length: '1:57' },
];

const Queue = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" icon={ListMusic} onClick={() => setOpen(true)}>
        Up next
      </Button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DialogHeader close>
          <DialogTitle>Up next</DialogTitle>
          <DialogSubtitle>12 songs · 44 min</DialogSubtitle>
        </DialogHeader>
        <DialogContent>
          <ol className="dr-queue">
            {QUEUE.map((song, at) => (
              <li key={song.title}>
                <span className="dr-at">{at + 1}</span>
                <span className="dr-song">
                  <b>{song.title}</b>
                  <span>{song.artist}</span>
                </span>
                <span className="dr-len">{song.length}</span>
              </li>
            ))}
          </ol>
        </DialogContent>
      </Drawer>
    </>
  );
};
Queue.displayName = 'Queue';

const FilterDrawer = () => {
  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState('added');
  return (
    <>
      <Button variant="secondary" icon={SlidersHorizontal} onClick={() => setOpen(true)}>
        Filter films
      </Button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DialogHeader close>
          <DialogTitle>Filter films</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <div className="dr-filters">
            <RadioGroup label="Sort by" value={sort} onValueChange={setSort}>
              <Radio value="added" label="Recently added" />
              <Radio value="title" label="Title" />
              <Radio value="year" label="Release year" />
            </RadioGroup>
            <div className="dr-checks">
              <span className="dr-label">Show</span>
              <Checkbox label="Unwatched only" defaultChecked />
              <Checkbox label="4K" />
              <Checkbox label="With subtitles" />
            </div>
          </div>
        </DialogContent>
        <DialogFooter
          dismiss={{ label: 'Reset' }}
          confirm={{ label: 'Show 128 films', onChoose: () => setOpen(false) }}
        />
      </Drawer>
    </>
  );
};
FilterDrawer.displayName = 'FilterDrawer';

const DrawerPage = () => (
  <Section
    title="Drawer"
    note="Drawer is built on Base UI's Drawer: a dialog that rises from the foot of the screen, for something worth stepping aside to rather than stopping for. It wears the same double frame as Dialog with its top corners rounded and its foot running off the screen, and holds the same DialogHeader, DialogContent and DialogFooter. It follows a swipe down from anywhere on it and lets go past halfway or on a quick flick, the backdrop clearing as it goes; the grabber at the top closes it on a click too. It fills the width on a phone."
  >
    <Demo title="A queue">
      <Row>
        <Queue />
      </Row>
    </Demo>
    <Demo title="Filters, with a footer">
      <Row>
        <FilterDrawer />
      </Row>
    </Demo>
  </Section>
);
DrawerPage.displayName = 'DrawerPage';

export { DrawerPage };
