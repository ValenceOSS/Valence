import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ColourInput } from '@ValenceLabs/core/components/ColourInput/ColourInput';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { InputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroup';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';

const PROFILE = [
  '#456af6',
  '#69ff91',
  '#fcff69',
  '#ffac69',
  '#ff6969',
  '#c069ff',
  '#69e1ff',
  '#ff69c8',
  '#f2f2f4',
  '#272727',
];

const ColourInputPage = () => {
  const [accent, setAccent] = useState('#456af6');
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="Any colour"
        note="ColourInput is Input's box with a swatch and the hex code. Type a code (3 or 6 digits, with or without #) and it takes it as soon as it's whole; anything else goes back when you leave. The swatch opens a panel like Dropdown's: a square of shades of one hue, a hue strip, and, where the browser has one, an eyedropper for any colour on the screen. Everything moves with the arrow keys too: shift for bigger steps."
      >
        <Demo title="Profile colour" wide>
          <div className="in-stack ci-preview">
            <Field label="Profile colour" description="Used for your avatar and highlights.">
              <ColourInput value={accent} onValueChange={setAccent} presets={PROFILE} />
            </Field>
            <Avatar name="Your avatar" initials="VG" colour={accent} size="xl" tooltip={false} />
          </div>
        </Demo>
        <Demo title="Without ready colours">
          <Field label="Subtitle colour">
            <ColourInput defaultValue="#fcff69" />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Sizes, shapes and groups"
        note="Sizes and the pill shape match Input; in an InputGroup it joins like any other piece."
      >
        <Demo title="Sizes" wide>
          <div className="in-stack">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <ColourInput
                key={s}
                size={s}
                defaultValue="#ff6969"
                aria-label={`Colour, size ${s}`}
              />
            ))}
            <ColourInput shape="pill" defaultValue="#69e1ff" aria-label="Colour, pill" />
          </div>
        </Demo>
        <Demo title="Joined to an action">
          <Field label="Theme accent">
            <InputGroup>
              <ColourInput defaultValue="#c069ff" presets={PROFILE} />
              <Button>Reset</Button>
            </InputGroup>
          </Field>
        </Demo>
      </Section>
      <Section
        title="States and forms"
        note="Read-only shows the colour but won't open or change; disabled washes out. With a name it's sent in forms as the hex code."
      >
        <Demo title="States">
          <Row>
            <Field label="Read-only">
              <ColourInput readOnly defaultValue="#69ff91" />
            </Field>
            <Field label="Disabled" disabled>
              <ColourInput disabled defaultValue="#ffac69" />
            </Field>
          </Row>
        </Demo>
        <Demo title="Swatch alone">
          <div className="flex items-center gap-3">
            <ColourInput look="swatch" aria-label="Top colour" defaultValue="#e86a85" />
            <ColourInput look="swatch" aria-label="Bottom colour" defaultValue="#3a0f14" />
          </div>
        </Demo>

        <Demo title="In a form">
          <Form onFormSubmit={(v) => setSent(String(v.colour))}>
            <Field name="colour" label="Library colour">
              <ColourInput name="colour" defaultValue="#456af6" presets={PROFILE} />
            </Field>
            <FormActions>
              <Button type="submit">Save</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">Sent {sent}.</p>}
          </Form>
        </Demo>
      </Section>
    </>
  );
};
ColourInputPage.displayName = 'ColourInputPage';

export { ColourInputPage };
