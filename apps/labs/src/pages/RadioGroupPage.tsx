import { Monitor, Smartphone, Tv } from '@keyline-icons/react';
import { useState } from 'react';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarBorder } from '@ValenceLabs/core/components/AvatarBorder/AvatarBorder';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Radio } from '@ValenceLabs/core/components/Radio/Radio';
import { RadioGroup } from '@ValenceLabs/core/components/RadioGroup/RadioGroup';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const RadioGroupPage = () => {
  const [plan, setPlan] = useState<string | null>('standard');
  const [colour, setColour] = useState<string | null>('#456af6');
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="One of a few"
        note="RadioGroup is Base UI's RadioGroup: one Tab stop, arrow keys move the choice, and it's read as a set of radio buttons. Radio is each option. plain puts a dot beside each label; the dot fills like the primary Button and its pip pops in."
      >
        <Demo title="Plain">
          <RadioGroup label="Start playback" defaultValue="resume">
            <Radio value="resume" label="Where I left off" />
            <Radio
              value="start"
              label="From the beginning"
              description="Ignores what you've already watched."
            />
            <Radio value="ask" label="Ask each time" />
            <Radio value="never" label="Unavailable" disabled />
          </RadioGroup>
        </Demo>
        <Demo title="Sizes">
          <div className="in-stack">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <RadioGroup key={s} size={s} label={`Size ${s}`} hideLabel defaultValue="a">
                <Radio value="a" label={`On (${s})`} />
              </RadioGroup>
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="Rows and tiles"
        note="rows makes the whole row the button, with something on the right to tell them apart; a tint glides to the row chosen. tiles sets a few weighty options side by side, led by a picture, and a frame glides between them."
      >
        <Demo title="Rows" wide>
          <RadioGroup look="rows" label="Download quality" value={plan} onValueChange={setPlan}>
            <Radio
              value="saver"
              label="Data saver"
              description="Fine on a phone."
              aside="0.3 GB/h"
            />
            <Radio
              value="standard"
              label="Standard"
              description="Good on any screen."
              aside="1 GB/h"
            />
            <Radio value="high" label="High" description="Best for a TV." aside="3 GB/h" />
            <Radio
              value="original"
              label="Original"
              description="Not available offline."
              aside="18 GB/h"
              disabled
            />
          </RadioGroup>
        </Demo>
        <Demo title="Tiles" wide>
          <RadioGroup look="tiles" label="Cast to" defaultValue="tv">
            <Radio value="tv" label="Living room TV" description="Apple TV" picture={<Tv />} />
            <Radio value="desk" label="Office" description="Mac" picture={<Monitor />} />
            <Radio value="phone" label="This phone" description="Here" picture={<Smartphone />} />
          </RadioGroup>
        </Demo>
      </Section>
      <Section
        title="Cards"
        note="cards draws each option as a square picture over its name, in a grid that fills its width: for choices that are best seen, like a font, a filter or a style. The chosen card is ringed in the text colour."
      >
        <Demo title="Font" wide>
          <RadioGroup look="cards" label="Font" defaultValue="Inter">
            {[
              ['Inter', 'Inter, sans-serif', 600],
              ['Georgia', 'Georgia, serif', 700],
              ['Mono', 'ui-monospace, monospace', 500],
              ['Cursive', 'cursive', 400],
              ['System', 'system-ui', 800],
            ].map(([name, family, weight]) => (
              <Radio
                key={String(name)}
                value={String(name)}
                label={String(name)}
                picture={
                  <span
                    className="grid place-items-center text-2xl"
                    style={{ fontFamily: String(family), fontWeight: Number(weight) }}
                  >
                    Gg
                  </span>
                }
              />
            ))}
          </RadioGroup>
        </Demo>
      </Section>
      <Section
        title="Swatches"
        note="swatches draws each option as its colour, ringed when chosen; each still says its name to screen readers and on hover."
      >
        <Demo title="Accent">
          <RadioGroup
            look="swatches"
            label="Accent colour"
            description={`Chosen: ${colour ?? 'none'}`}
            value={colour}
            onValueChange={setColour}
          >
            {[
              ['#456af6', 'Blurple'],
              ['#69ff91', 'Mint'],
              ['#fcff69', 'Lemon'],
              ['#ffac69', 'Peach'],
              ['#ff6969', 'Coral'],
              ['#f2f2f4', 'Mist'],
            ].map(([c, n]) => (
              <Radio key={c} value={c ?? ''} label={n ?? ''} />
            ))}
          </RadioGroup>
        </Demo>
        <Demo title="Pictures" wide>
          <RadioGroup label="Border" look="pictures" defaultValue="glow" className="max-w-xs">
            {(['ring', 'gradient', 'glow', 'dashed', 'double'] as const).map((kind) => (
              <Radio
                key={kind}
                value={kind}
                label={kind[0]?.toUpperCase() + kind.slice(1)}
                picture={
                  <AvatarBorder kind={kind} colour="#e86a85" to="#8b5ce8" className="size-14">
                    <Avatar
                      name="Marques"
                      src="/art/interstellar-poster-w640.webp"
                      size="lg"
                      className="size-full"
                    />
                  </AvatarBorder>
                }
              />
            ))}
          </RadioGroup>
        </Demo>

        <Demo title="In a form">
          <Form onFormSubmit={(v) => setSent(String(v.speed))}>
            <Field
              name="speed"
              label="Speed"
              hideLabel
              messages={{ valueMissing: 'Choose a speed.' }}
            >
              <RadioGroup name="speed" required label="Playback speed">
                <Radio value="1" label="Normal" />
                <Radio value="1.5" label="1.5×" />
                <Radio value="2" label="2×" />
              </RadioGroup>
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
RadioGroupPage.displayName = 'RadioGroupPage';

export { RadioGroupPage };
