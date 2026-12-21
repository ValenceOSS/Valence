import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Checkbox } from '@ValenceLabs/core/components/Checkbox/Checkbox';
import { CheckboxGroup } from '@ValenceLabs/core/components/CheckboxGroup/CheckboxGroup';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const LIBRARIES = ['films', 'shows', 'music', 'books'];

const CheckboxPage = () => {
  const [chosen, setChosen] = useState<string[]>(['films']);
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="Ticking a choice"
        note="Checkbox is Base UI's Checkbox with its label beside it, so pressing the words ticks it too. The box is Input's; ticked it fills like the primary Button, pops, and draws its tick on. It's for choices sent with a form; Switch is for things that take effect at once."
      >
        <Demo title="Plain">
          <div className="in-stack">
            <Checkbox label="Remember this device" defaultChecked />
            <Checkbox
              label="Send me a weekly summary"
              description="What was added and what everyone watched."
            />
            <Checkbox label="Disabled" disabled />
            <Checkbox label="Disabled and ticked" disabled defaultChecked />
          </div>
        </Demo>
        <Demo title="Sizes">
          <div className="in-stack">
            <Checkbox size="sm" label="Small" defaultChecked />
            <Checkbox size="md" label="Medium" defaultChecked />
            <Checkbox size="lg" label="Large" defaultChecked />
          </div>
        </Demo>
      </Section>
      <Section
        title="Several of a set"
        note="CheckboxGroup holds the chosen values. A Checkbox given parent selects or clears them all, and shows a dash while only some are chosen."
      >
        <Demo title="With select all">
          <CheckboxGroup
            label="Libraries to share"
            description={`${chosen.length} of ${LIBRARIES.length} shared.`}
            value={chosen}
            onValueChange={setChosen}
            allValues={LIBRARIES}
          >
            <Checkbox parent label="All libraries" />
            {LIBRARIES.map((l) => (
              <Checkbox key={l} name="library" value={l} label={l[0]?.toUpperCase() + l.slice(1)} />
            ))}
          </CheckboxGroup>
        </Demo>
        <Demo title="As cards" wide>
          <CheckboxGroup label="Download for offline" look="grid" defaultValue={['subs']}>
            <Checkbox look="card" value="hd" label="Full HD" description="About 3 GB an hour." />
            <Checkbox
              look="card"
              value="subs"
              label="Subtitles"
              description="Every language available."
            />
            <Checkbox
              look="card"
              value="extras"
              label="Extras"
              description="Trailers and behind the scenes."
            />
          </CheckboxGroup>
        </Demo>
      </Section>
      <Section
        title="In a form"
        note="required must be ticked before the form submits; the box turns red until it is."
      >
        <Demo title="Required">
          <Form onFormSubmit={() => setSent('Account created.')}>
            <Field
              name="terms"
              label="Terms"
              hideLabel
              messages={{ valueMissing: 'Accept the terms to continue.' }}
            >
              <Checkbox name="terms" required label="I accept the terms of use" />
            </Field>
            <FormActions>
              <Button type="submit">Create account</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">{sent}</p>}
          </Form>
        </Demo>
      </Section>
    </>
  );
};
CheckboxPage.displayName = 'CheckboxPage';

export { CheckboxPage };
