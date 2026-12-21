import { At, Lock, User } from '@keyline-icons/react';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const USERNAME = z
  .string()
  .min(3, 'At least 3 characters.')
  .regex(/^[a-z0-9_]+$/, 'Lower-case letters, numbers and _ only.');

const SIGN_UP = z
  .object({
    email: z.email('Enter an email address.'),
    password: z.string().min(8, 'At least 8 characters.'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Passwords don't match.",
    path: ['confirm'],
  });

const AriaReadout = () => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [rows, setRows] = useState<string[][]>([]);
  useEffect(() => {
    const box = ref.current?.closest('.demo');
    if (!box) return undefined;
    const read = () => {
      const input = box.querySelector<HTMLInputElement>('.v-input-control');
      if (!input) return;
      const said = (input.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? '');
      setRows([
        ['label', input.labels?.[0]?.textContent ?? '—'],
        ['required', String(input.required)],
        ['aria-invalid', input.getAttribute('aria-invalid') ?? '—'],
        ['described by', said.length === 0 ? '—' : said.join(' · ')],
      ]);
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(box, { subtree: true, attributes: true, childList: true, characterData: true });
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={ref} className="aria-readout">
      {rows.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
};
AriaReadout.displayName = 'AriaReadout';

const FieldPage = () => {
  const [sent, setSent] = useState<string | null>(null);
  const [server, setServer] = useState<Record<string, string>>({});
  return (
    <>
      <Section
        title="Field"
        note="Field is one question: a label, an optional line explaining it, the control, and the error. It's Base UI's Field, so the label, description and error are wired to the control for screen readers without the caller doing anything, and any control inside it (Input, Select, Checkbox…) gets the same treatment."
      >
        <Demo title="Label only">
          <Field label="Display name">
            <Input defaultValue="Marques" />
          </Field>
        </Demo>
        <Demo title="With a description">
          <Field label="Library folder" description="Where Valence looks for new films.">
            <Input defaultValue="/Volumes/Media/Films" />
          </Field>
        </Demo>
        <Demo title="Something beside the label">
          <Field label="Server URL" aside={<span>From your router</span>}>
            <Input defaultValue="http://192.168.1.20:8096" />
          </Field>
        </Demo>
        <Demo title="Label read out, not shown">
          <Field label="Search" hideLabel>
            <Input placeholder="Search" />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Built-in HTML rules"
        note="required, type, minLength, maxLength, min, max, step and pattern all work as plain HTML attributes on Input. Base UI reads the browser's own check, so nothing is duplicated in JavaScript. The browser's messages come in the browser's language; pass messages to use your own (translated) wording for each rule instead."
      >
        <Demo title="Browser wording">
          <Field label="Email" validationMode="onBlur">
            <Input icon={At} type="email" required placeholder="you@example.com" />
          </Field>
        </Demo>
        <Demo title="Our wording, per rule">
          <Field
            label="PIN"
            validationMode="onBlur"
            messages={{
              valueMissing: 'Enter your PIN.',
              patternMismatch: 'Four digits, like 1234.',
            }}
          >
            <Input
              required
              pattern="[0-9]{4}"
              inputMode="numeric"
              maxLength={4}
              placeholder="1234"
            />
          </Field>
        </Demo>
        <Demo title="Range">
          <Field
            label="Rating"
            validationMode="onChange"
            messages={{ rangeOverflow: 'Ten at most.', rangeUnderflow: 'One at least.' }}
          >
            <Input type="number" min={1} max={10} defaultValue="11" unit="/ 10" />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Zod"
        note="schema takes a Zod schema (or anything that follows Standard Schema, such as Valibot or ArkType) and shows its messages. It runs after the HTML rules, so required still comes from the browser. Several issues at once are listed."
      >
        <Demo title="On one field">
          <Field label="Username" validationMode="onChange" schema={USERNAME}>
            <Input icon={User} placeholder="Try “A b”" />
          </Field>
        </Demo>
        <Demo title="Set by the caller">
          <Field label="Display name" error="This name is already taken.">
            <Input defaultValue="admin" />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Form"
        note="Form is Base UI's Form. On submit it runs every field's HTML rules and schema, then the form's own schema, which can compare fields, such as checking two passwords match. Each issue goes to the field named in its path. The cursor goes to the first wrong field, wrong boxes give a small shake, and an error clears as soon as that field changes. Errors the server sends back go in errors by field name; try the email taken@valence.media."
      >
        <Demo title="Sign up, checked by one Zod schema" wide>
          <Form
            schema={SIGN_UP}
            errors={server}
            onFormSubmit={(values) => {
              if (values.email === 'taken@valence.media') {
                setServer({ email: 'An account already uses this email.' });
                setSent(null);
                return;
              }
              setServer({});
              setSent(String(values.email));
            }}
          >
            <Field name="email" label="Email">
              <Input icon={At} type="email" required autoComplete="email" />
            </Field>
            <Field name="password" label="Password" description="At least 8 characters.">
              <Input icon={Lock} type="password" required autoComplete="new-password" />
            </Field>
            <Field name="confirm" label="Confirm password">
              <Input icon={Lock} type="password" required autoComplete="new-password" />
            </Field>
            <FormActions>
              <Button
                type="reset"
                variant="ghost"
                onClick={() => {
                  setServer({});
                  setSent(null);
                }}
              >
                Clear
              </Button>
              <Button type="submit">Create account</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">Created an account for {sent}.</p>}
          </Form>
        </Demo>
      </Section>
      <Section
        title="Accessibility"
        note="Base UI wires every part for you: the label is the input's label, the description and error are linked with aria-describedby, aria-invalid is set while the answer is wrong, required is the native attribute, and the error is a polite live region so it's read out when it appears. The panel beside the field shows exactly what a screen reader gets, live."
      >
        <Demo title="What a screen reader gets" wide>
          <div className="aria-pair">
            <Field
              label="Library name"
              description="Shown in the sidebar."
              validationMode="onChange"
              schema={z.string().min(2, 'At least 2 characters.')}
            >
              <Input required placeholder="Type one letter" />
            </Field>
            <AriaReadout />
          </div>
        </Demo>
      </Section>
    </>
  );
};
FieldPage.displayName = 'FieldPage';

export { FieldPage };
