import { SquarePen } from '@keyline-icons/react';
import { Info } from '@keyline-icons/react/fill';
import { useState } from 'react';
import { Demo, Row, Section } from '../lab/Demo';
import { Button } from '../ui/Button/Button';
import { Dialog } from '../ui/Dialog/Dialog';
import { DialogContent } from '../ui/Dialog/DialogContent';
import { DialogFooter } from '../ui/Dialog/DialogFooter';
import { DialogHeader } from '../ui/Dialog/DialogHeader';
import { DialogSubtitle } from '../ui/Dialog/DialogSubtitle';
import { DialogTitle } from '../ui/Dialog/DialogTitle';
import { Field } from '../ui/Field/Field';
import { Input } from '../ui/Input/Input';
import { TextArea } from '../ui/Input/TextArea';
import { Switch } from '../ui/Switch/Switch';
import { RadioGroup } from '../ui/RadioGroup/RadioGroup';
import { Radio } from '../ui/RadioGroup/Radio';
import { Stepper } from '../ui/Stepper/Stepper';

const LIBRARY_STEPS = [
  { value: 'kind', label: 'What it holds' },
  { value: 'folder', label: 'Where it lives' },
  { value: 'name', label: 'What to call it' },
];

const StepsDemo = () => {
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
        <DialogHeader below={<Stepper label="Adding a library" shape="bar" steps={LIBRARY_STEPS} current={LIBRARY_STEPS[at]?.value ?? 'kind'} />} close>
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
              <Field label="Folder" description="Valence watches it for anything new."><Input defaultValue="/Volumes/Media/Films" /></Field>
              <Switch label="Scan it straight away" defaultChecked />
            </div>
          ) : (
            <div className="dg-form">
              <Field label="Name"><Input defaultValue="Films" /></Field>
              <Field label="Sort them by" optional><Input placeholder="Title" /></Field>
            </div>
          )}
        </DialogContent>
        <DialogFooter
          lead={at === 0 ? undefined : <Button variant="ghost" onClick={() => setAt((n) => n - 1)}>Back</Button>}
          dismiss={{ label: 'Cancel', onChoose: () => setOpen(false) }}
          confirm={{ label: last ? 'Add library' : 'Continue', onChoose: () => (last ? setOpen(false) : setAt((n) => n + 1)) }}
        />
      </Dialog>
    </>
  );
};

const EditDemo = () => {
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
      <Button icon={SquarePen} onClick={() => setOpen(true)}>Edit details</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader close>
          <DialogTitle>Edit details</DialogTitle>
          <DialogSubtitle>Arrival (2016)</DialogSubtitle>
        </DialogHeader>
        <DialogContent>
          <div className="dg-form">
            <Field label="Title"><Input defaultValue="Arrival" /></Field>
            <Field label="Sort title"><Input defaultValue="Arrival" /></Field>
            <Field label="Original title" optional><Input placeholder="As released" /></Field>
            <Field label="Tagline"><Input defaultValue="Why are they here?" /></Field>
            <Field label="Summary"><TextArea rows={5} defaultValue="When twelve mysterious spacecraft appear around the world, linguistics professor Louise Banks is tasked with interpreting the language of the apparent alien visitors." /></Field>
            <Field label="Studio"><Input defaultValue="Paramount Pictures" /></Field>
            <Field label="Release date"><Input defaultValue="11 November 2016" /></Field>
            <Field label="Content rating"><Input defaultValue="12A" /></Field>
            <Switch label="Lock these details" defaultChecked />
          </div>
        </DialogContent>
        <DialogFooter dismiss={{ label: 'Cancel', onChoose: () => setOpen(false) }} confirm={{ label: 'Save', onChoose: save, loading: saving }} />
      </Dialog>
    </>
  );
};

const StageDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Open a stage</Button>
      <Dialog open={open} onOpenChange={setOpen} size="stage" edge="#c0663c">
        <DialogHeader close>
          <DialogTitle>Arrival</DialogTitle>
          <DialogSubtitle>2016 · 1 h 56 min · Sci-fi</DialogSubtitle>
        </DialogHeader>
        <DialogContent><div className="dg-stage">The stage size is for something you look at more than fill in, like a title's page. Its rim takes the artwork's colour through edge.</div></DialogContent>
      </Dialog>
    </>
  );
};

const HeldDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>Open a held dialog</Button>
      <Dialog open={open} onOpenChange={setOpen} holdsOutsideClicks>
        <DialogHeader compact actions={<Button variant="ghost" size="sm" icon={Info} label="Help" />}>
          <DialogTitle>Finish setting up</DialogTitle>
          <DialogSubtitle>This one stays open until you choose</DialogSubtitle>
        </DialogHeader>
        <DialogContent><p className="dg-p">Clicking outside or pressing Escape won't close it, so nothing half-done gets lost.</p></DialogContent>
        <DialogFooter note="The library folder couldn't be reached." dismiss={{ label: 'Later', onChoose: () => setOpen(false) }} confirm={{ label: 'Try again', onChoose: () => setOpen(false) }} />
      </Dialog>
    </>
  );
};

const DialogPage = () => (
  <>
    <Section title="Dialog" note="Dialog replaces Dialog and its parts on Base UI's Dialog: an outer shell holding a face, framed twice like the app's panels, over a blurred backdrop. It fades in growing from 95%, leaves faster than it came, and slides up from the bottom on a phone, where it fills the screen. Focus moves into it, stays there, and goes back to whatever opened it. DialogHeader holds DialogTitle, which names it for screen readers, and DialogSubtitle, which describes it; DialogContent scrolls and blurs into the foot while there's more below; DialogFooter puts dismiss before confirm, stacking them on a phone.">
      <Demo title="Editing a film" wide><Row><EditDemo /></Row></Demo>
    </Section>
    <Section title="Several steps" note="For a dialog that walks through steps, DialogContent takes step: each new step slides in from the side it's heading, back or forward, and the dialog eases to its new height rather than jumping. A Stepper bar under the title says where you are; the footer leads with Back once there's somewhere to go back to, and the last step's button says what it does.">
      <Demo title="Adding a library" wide><Row><StepsDemo /></Row></Demo>
    </Section>
    <Section title="Sizes and holding" note="The stage size is wider and taller, for a title's page. edge tints the shell's rim with the artwork's colour, as the show, film and book dialogs do. holdsOutsideClicks keeps a dialog open through clicks outside and Escape, for something that shouldn't be lost halfway. DialogHeader's close puts a close button in the header and actions holds anything beside it, such as help; a held dialog leaves close out. The footer can carry a note, which is read out when it appears.">
      <Demo title="Stage, with an edge"><Row><StageDemo /></Row></Demo>
      <Demo title="Held"><Row><HeldDemo /></Row></Demo>
    </Section>
  </>
);
DialogPage.displayName = 'DialogPage';

export { DialogPage };
