import { ScrollArea } from '@ValenceLabs/core/components/ScrollArea/ScrollArea';
import { SquarePen } from '@keyline-icons/react';
import { Info, Sparkles } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogCover } from '@ValenceLabs/core/components/DialogCover/DialogCover';
import { filmOf } from '@ValenceLabsSite/pages/media/filmOf';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { TextArea } from '@ValenceLabs/core/components/TextArea/TextArea';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { Stepper } from '@ValenceLabs/core/components/Stepper/Stepper';

const LIBRARY_STEPS = [
  { value: 'kind', label: 'What it holds' },
  { value: 'folder', label: 'Where it lives' },
  { value: 'name', label: 'What to call it' },
];

const Steps = () => {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [kind, setKind] = useState('films');
  const last = at === LIBRARY_STEPS.length - 1;
  const begin = () => {
    setAt(0);
    setOpen(true);
  };
  return (
    <>
      <Button onClick={begin}>Add a library</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader
          below={
            <Stepper
              label="Adding a library"
              shape="bar"
              steps={LIBRARY_STEPS}
              current={LIBRARY_STEPS[at]?.value ?? 'kind'}
            />
          }
          close
        >
          <DialogTitle>Add a library</DialogTitle>
        </DialogHeader>
        <DialogContent step={at}>
          {at === 0 ? (
            <RadioGroup label="What it holds" value={kind} onValueChange={setKind}>
              <Radio value="films" label="Films" description="One file or folder per film" />
              <Radio value="shows" label="Shows" description="Seasons and episodes" />
              <Radio value="audio" label="Audiobooks" description="Chapters, read aloud" />
            </RadioGroup>
          ) : at === 1 ? (
            <div className="dg-form">
              <Field label="Folder" description="Valence watches it for anything new.">
                <Input defaultValue="/Volumes/Media/Films" />
              </Field>
              <Switch label="Scan it straight away" defaultChecked />
            </div>
          ) : (
            <div className="dg-form">
              <Field label="Name">
                <Input defaultValue="Films" />
              </Field>
              <Field label="Sort them by" optional>
                <Input placeholder="Title" />
              </Field>
            </div>
          )}
        </DialogContent>
        <DialogFooter
          lead={
            at === 0 ? undefined : (
              <Button variant="ghost" onClick={() => setAt((n) => n - 1)}>
                Back
              </Button>
            )
          }
          dismiss={{ label: 'Cancel', onChoose: () => setOpen(false) }}
          confirm={{
            label: last ? 'Add library' : 'Continue',
            onChoose: () => (last ? setOpen(false) : setAt((n) => n + 1)),
          }}
        />
      </Dialog>
    </>
  );
};
Steps.displayName = 'Steps';

const EditDetails = () => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      setOpen(false);
    }, 900);
  };
  return (
    <>
      <Button icon={SquarePen} onClick={() => setOpen(true)}>
        Edit details
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader close>
          <DialogTitle>Edit details</DialogTitle>
          <DialogSubtitle>Arrival (2016)</DialogSubtitle>
        </DialogHeader>
        <DialogContent>
          <div className="dg-form">
            <Field label="Title">
              <Input defaultValue="Arrival" />
            </Field>
            <Field label="Sort title">
              <Input defaultValue="Arrival" />
            </Field>
            <Field label="Original title" optional>
              <Input placeholder="As released" />
            </Field>
            <Field label="Tagline">
              <Input defaultValue="Why are they here?" />
            </Field>
            <Field label="Summary">
              <TextArea
                rows={5}
                defaultValue="When twelve mysterious spacecraft appear around the world, linguistics professor Louise Banks is tasked with interpreting the language of the apparent alien visitors."
              />
            </Field>
            <Field label="Studio">
              <Input defaultValue="Paramount Pictures" />
            </Field>
            <Field label="Release date">
              <Input defaultValue="11 November 2016" />
            </Field>
            <Field label="Content rating">
              <Input defaultValue="12A" />
            </Field>
            <Switch label="Lock these details" defaultChecked />
          </div>
        </DialogContent>
        <DialogFooter
          dismiss={{ label: 'Cancel', onChoose: () => setOpen(false) }}
          confirm={{ label: 'Save', onChoose: save, loading: saving }}
        />
      </Dialog>
    </>
  );
};
EditDetails.displayName = 'EditDetails';

const SHEET_RESULTS = [
  'Arrival',
  'Blade Runner 2049',
  'Dune',
  'Dune: Part Two',
  'Enemy',
  'Incendies',
  'Prisoners',
  'Sicario',
  'Contact',
  'Interstellar',
  'Gravity',
  'Moon',
  'Annihilation',
  'Ex Machina',
  'Under the Skin',
  'Solaris',
  'Stalker',
  'Children of Men',
  'Her',
  'Gattaca',
  'Primer',
  'Coherence',
  'Sunshine',
  'The Martian',
  'First Man',
  'Ad Astra',
  'Tenet',
  'Inception',
] as const;

const SheetDialog = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a sheet
      </Button>
      <Dialog open={open} onOpenChange={setOpen} size="sheet" label="Search">
        <div className="flex shrink-0 flex-col gap-2 border-b border-line px-6 pt-8 pb-4">
          <Input
            aria-label="Search"
            look="bare"
            size="xl"
            type="search"
            autoFocus
            placeholder="Everything you own"
          />
          <p className="text-muted">
            The sheet size rises from the foot of the screen and stands almost its whole height, for
            something you stay in a while, like search. Pull its grabber down, or tap it, to lower
            it. What it finds scrolls beneath the field.
          </p>
        </div>
        <ScrollArea className="flex-1" label="Results">
          <ul className="flex flex-col px-6 py-4">
            {SHEET_RESULTS.map((title) => (
              <li key={title} className="border-b border-line py-3 last:border-b-0">
                {title}
              </li>
            ))}
          </ul>
        </ScrollArea>
      </Dialog>
    </>
  );
};
SheetDialog.displayName = 'SheetDialog';

const StageDialog = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a stage
      </Button>
      <Dialog open={open} onOpenChange={setOpen} size="stage" edge="#c0663c">
        <DialogHeader close>
          <DialogTitle>Arrival</DialogTitle>
          <DialogSubtitle>2016 · 1 h 56 min · Sci-fi</DialogSubtitle>
        </DialogHeader>
        <DialogContent>
          <div className="dg-stage">
            The stage size is for something you look at more than fill in, like a title's page. Its
            rim takes the artwork's colour through edge.
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
StageDialog.displayName = 'StageDialog';

const HeldDialog = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open a held dialog
      </Button>
      <Dialog open={open} onOpenChange={setOpen} holdsOutsideClicks>
        <DialogHeader
          compact
          actions={<Button variant="ghost" size="sm" icon={Info} label="Help" />}
        >
          <DialogTitle>Finish setting up</DialogTitle>
          <DialogSubtitle>This one stays open until you choose</DialogSubtitle>
        </DialogHeader>
        <DialogContent>
          <p className="dg-p">
            Clicking outside or pressing Escape won't close it, so nothing half-done gets lost.
          </p>
        </DialogContent>
        <DialogFooter
          note="The library folder couldn't be reached."
          dismiss={{ label: 'Later', onChoose: () => setOpen(false) }}
          confirm={{ label: 'Try again', onChoose: () => setOpen(false) }}
        />
      </Dialog>
    </>
  );
};
HeldDialog.displayName = 'HeldDialog';

const FILM = filmOf('interstellar');

/** A cover dialog telling someone a better copy of a film arrived, the film's backdrop across its top. */
const Arrived = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        A better copy arrived
      </Button>
      <Dialog open={open} onOpenChange={setOpen} size="cover">
        <DialogCover src={FILM.backdrop} />
        <DialogHeader>
          <DialogTitle>Interstellar is now in 4K</DialogTitle>
          <DialogSubtitle>
            A 4K Dolby Vision copy replaced the 1080p one. You'll carry on from 1:11:20.
          </DialogSubtitle>
        </DialogHeader>
        <DialogFooter
          dismiss={{ label: 'Later', onChoose: () => setOpen(false) }}
          confirm={{ label: 'Carry on watching', onChoose: () => setOpen(false) }}
        />
      </Dialog>
    </>
  );
};
Arrived.displayName = 'Arrived';

/** A cover dialog announcing a new version, with marks floating over a wash of colour instead of a picture. */
const WhatsNew = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        What's new
      </Button>
      <Dialog open={open} onOpenChange={setOpen} size="cover">
        <DialogCover>
          <span className="dc-mark dc-mark-big">
            <Sparkles />
          </span>
          <span className="dc-mark dc-mark-a">
            <Sparkles />
          </span>
          <span className="dc-mark dc-mark-b">
            <Sparkles />
          </span>
        </DialogCover>
        <DialogHeader>
          <DialogTitle>Valence 1.12 is here</DialogTitle>
          <DialogSubtitle>
            New charts for how your server is doing, and a quicker home screen.
          </DialogSubtitle>
        </DialogHeader>
        <DialogFooter
          dismiss={{ label: 'Not now', onChoose: () => setOpen(false) }}
          confirm={{ label: 'See what’s new', onChoose: () => setOpen(false) }}
        />
      </Dialog>
    </>
  );
};
WhatsNew.displayName = 'WhatsNew';

const DialogPage = () => (
  <>
    <Section
      title="Dialog"
      note="Dialog is built on Base UI's Dialog: an outer shell holding a face, framed twice like the app's panels, over a blurred backdrop. It fades in growing from 95%, leaves faster than it came, and slides up from the bottom on a phone, where it fills the screen. Focus moves into it, stays there, and goes back to whatever opened it. DialogHeader holds DialogTitle, which names it for screen readers, and DialogSubtitle, which describes it; DialogContent scrolls and blurs into the foot while there's more below; DialogFooter puts dismiss before confirm, stacking them on a phone."
    >
      <Demo title="Editing a film" wide>
        <Row>
          <EditDetails />
        </Row>
      </Demo>
    </Section>
    <Section
      title="Several steps"
      note="For a dialog that walks through steps, DialogContent takes step: each new step slides in from the side it's heading, back or forward, and the dialog eases to its new height rather than jumping. A Stepper bar under the title says where you are; the footer leads with Back once there's somewhere to go back to, and the last step's button says what it does."
    >
      <Demo title="Adding a library" wide>
        <Row>
          <Steps />
        </Row>
      </Demo>
    </Section>
    <Section
      title="Sizes and holding"
      note="The stage size is wider and taller, for a title's page. The sheet size rises from the foot of the screen, with a grabber that pulls it away. edge tints the shell's rim with the artwork's colour, as the show, film and book dialogs do. holdsOutsideClicks keeps a dialog open through clicks outside and Escape, for something that shouldn't be lost halfway. DialogHeader's close puts a close button in the header and actions holds anything beside it, such as help; a held dialog leaves close out. The footer can carry a note, which is read out when it appears."
    >
      <Demo title="Stage, with an edge">
        <Row>
          <StageDialog />
        </Row>
      </Demo>
      <Demo title="Sheet">
        <Row>
          <SheetDialog />
        </Row>
      </Demo>
      <Demo title="Held">
        <Row>
          <HeldDialog />
        </Row>
      </Demo>
    </Section>
    <Section
      title="Cover"
      note="The cover size is a narrow dialog led by a picture, for news and moments rather than forms. DialogCover runs it from edge to edge across the top and fades it into the dialog, settling in from a soft blur as the dialog opens. It takes an image, such as a film's backdrop, or a wash of colour with marks laid over it. The words below are centred, and the actions stack full width with the main one on top."
    >
      <Demo title="With a film's backdrop">
        <Row>
          <Arrived />
        </Row>
      </Demo>
      <Demo title="With floating marks">
        <Row>
          <WhatsNew />
        </Row>
      </Demo>
    </Section>
  </>
);
DialogPage.displayName = 'DialogPage';

export { DialogPage };
