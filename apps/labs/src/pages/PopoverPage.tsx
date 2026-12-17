import { Bell, Moon, SquarePen } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Popover } from '@ValenceLabs/core/components/Popover/Popover';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';

const NOTES = [
  { what: 'Dune: Part Two is ready to watch', when: '2 min ago', fresh: true },
  { what: 'Mum asked for Paddington 2', when: '1 hour ago', fresh: true },
  { what: 'The Cabin server came back online', when: 'Yesterday', fresh: false },
  { what: 'Season 3 of Severance finished downloading', when: 'Monday', fresh: false },
];

const Notes = () => {
  const [notes, setNotes] = useState(NOTES);
  return (
    <Popover
      label="Notifications"
      title="Notifications"
      actions={
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setNotes((all) => all.map((n) => ({ ...n, fresh: false })))}
        >
          Mark all read
        </Button>
      }
      trigger={<Button variant="ghost" icon={Bell} label="Notifications" />}
    >
      <ul className="po-notes">
        {notes.map((n) => (
          <li key={n.what} data-fresh={n.fresh || undefined}>
            <span>{n.what}</span>
            <small>{n.when}</small>
          </li>
        ))}
      </ul>
    </Popover>
  );
};
Notes.displayName = 'Notes';

const SleepTimer = () => {
  const [after, setAfter] = useState('30');
  return (
    <Popover
      label="Sleep timer"
      title="Sleep timer"
      side="top"
      align="start"
      trigger={
        <Button variant="secondary" icon={Moon}>
          Sleep timer
        </Button>
      }
    >
      <div className="po-stack">
        <RadioGroup label="Stop playing after" hideLabel value={after} onValueChange={setAfter}>
          <Radio value="15" label="15 minutes" />
          <Radio value="30" label="30 minutes" />
          <Radio value="60" label="An hour" />
          <Radio value="chapter" label="This chapter" />
        </RadioGroup>
        <Switch label="Fade out at the end" defaultChecked />
      </div>
    </Popover>
  );
};
SleepTimer.displayName = 'SleepTimer';

const RenameField = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('Late night drives');
  return (
    <Popover
      label="Rename playlist"
      open={open}
      onOpenChange={setOpen}
      align="start"
      trigger={
        <Button variant="secondary" icon={SquarePen}>
          {name}
        </Button>
      }
    >
      <form
        className="po-stack"
        onSubmit={(e) => {
          e.preventDefault();
          const next = new FormData(e.currentTarget).get('name');
          if (typeof next === 'string' && next.trim() !== '') setName(next.trim());
          setOpen(false);
        }}
      >
        <Field label="Playlist name">
          <Input name="name" defaultValue={name} />
        </Field>
        <div className="po-actions">
          <Button variant="secondary" size="sm" type="button" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit">
            Save
          </Button>
        </div>
      </form>
    </Popover>
  );
};
RenameField.displayName = 'RenameField';

const PopoverPage = () => (
  <Section
    title="Popover"
    note="Popover is built on Base UI's Popover: a panel hung off the control that opened it, for something richer than a menu, like a form, a set of choices or a list with its own controls. It grows out of its trigger exactly as a Dropdown does, and the trigger stays lit while it's open. It keeps to the screen wherever the trigger is, flipping side when there's no room, and scrolls inside past 70% of the screen. Opening it puts focus on the panel itself rather than its first control; Escape or a click outside closes it and focus goes back to the trigger. A title across the top can carry an action of its own."
  >
    <Demo title="A list with an action">
      <Row>
        <Notes />
      </Row>
    </Demo>
    <Demo title="Choices, opening upward">
      <Row>
        <SleepTimer />
      </Row>
    </Demo>
    <Demo title="A small form">
      <Row>
        <RenameField />
      </Row>
    </Demo>
  </Section>
);
PopoverPage.displayName = 'PopoverPage';

export { PopoverPage };
