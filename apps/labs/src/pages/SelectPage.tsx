import {
  Book,
  Film,
  Gauge,
  Globe,
  Headphones,
  Laptop,
  Monitor,
  Smartphone,
  Tv,
} from '@keyline-icons/react';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { InputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroup';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectGroup } from '@ValenceLabs/core/components/SelectGroup/SelectGroup';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

const QUALITY = (
  <>
    <SelectItem value="auto">Automatic</SelectItem>
    <SelectItem value="2160">4K</SelectItem>
    <SelectItem value="1080">1080p</SelectItem>
    <SelectItem value="720">720p</SelectItem>
    <SelectItem value="480" disabled>
      480p
    </SelectItem>
  </>
);

const SelectPage = () => {
  const [genres, setGenres] = useState<string[]>(['scifi', 'drama']);
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="One choice"
        note="Select is Base UI's Select. The box is drawn exactly like Input: same heights, corners, edge, glow and focus ring. The list is the Dropdown's: the same gliding highlight, rise and destructive tone. It opens below the box (above it when there's no room) and grows from behind it, exactly like a Dropdown."
      >
        <Demo title="In a Field">
          <Field label="Playback quality" description="Used when the connection allows it.">
            <Select defaultValue="auto">{QUALITY}</Select>
          </Field>
        </Demo>
        <Demo title="With a placeholder">
          <Field label="Library">
            <Select placeholder="Choose a library" icon={Film}>
              <SelectItem value="films">Films</SelectItem>
              <SelectItem value="shows">Shows</SelectItem>
              <SelectItem value="books">Audiobooks</SelectItem>
            </Select>
          </Field>
        </Demo>
      </Section>
      <Section
        title="Sizes"
        note="The same five heights as Button and Input, so a Select lines up in any row."
      >
        <Demo title="Beside a button of the same size" wide>
          <div className="in-stack">
            {SIZES.map((size) => (
              <Row key={size}>
                <Select size={size} defaultValue="1080" aria-label={`Quality, size ${size}`}>
                  {QUALITY}
                </Select>
                <Button size={size}>Apply</Button>
              </Row>
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="Icons, details and groups"
        note="Options can carry an icon and a quieter detail. showDetail repeats the detail in the box. Groups get a small heading; long lists scroll inside the popup."
      >
        <Demo title="Icons and details">
          <Field label="Play on">
            <Select defaultValue="tv" showDetail>
              <SelectItem value="tv" icon={Tv} detail="Living room">
                Apple TV
              </SelectItem>
              <SelectItem value="mac" icon={Laptop} detail="This Mac">
                MacBook Pro
              </SelectItem>
              <SelectItem value="phone" icon={Smartphone} detail="Marques's">
                iPhone
              </SelectItem>
              <SelectItem value="monitor" icon={Monitor} detail="Offline" disabled>
                Studio Display
              </SelectItem>
            </Select>
          </Field>
        </Demo>
        <Demo title="Groups in a long list">
          <Field label="Subtitle language">
            <Select defaultValue="en" icon={Globe}>
              <SelectItem value="off">Off</SelectItem>
              <Separator inset="menu" />
              <SelectGroup label="Recent">
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">French</SelectItem>
              </SelectGroup>
              <Separator inset="menu" />
              <SelectGroup label="All languages">
                {[
                  'Arabic',
                  'Chinese',
                  'Danish',
                  'Dutch',
                  'Finnish',
                  'German',
                  'Greek',
                  'Hindi',
                  'Italian',
                  'Japanese',
                  'Korean',
                  'Norwegian',
                  'Polish',
                  'Portuguese',
                  'Spanish',
                  'Swedish',
                  'Turkish',
                ].map((l) => (
                  <SelectItem key={l} value={l.toLowerCase()}>
                    {l}
                  </SelectItem>
                ))}
              </SelectGroup>
            </Select>
          </Field>
        </Demo>
      </Section>
      <Section
        title="Several choices"
        note="multiple lets several options be picked; the list stays open while you pick, and the box lists what's chosen. A disabled option can stand for one that's locked on."
      >
        <Demo title="Genres">
          <Field label="Genres">
            <Select
              multiple
              value={genres}
              onValueChange={(v: string[]) => setGenres(v)}
              placeholder="Any genre"
              icon={Book}
            >
              <SelectItem value="scifi">Sci-fi</SelectItem>
              <SelectItem value="drama">Drama</SelectItem>
              <SelectItem value="comedy">Comedy</SelectItem>
              <SelectItem value="horror">Horror</SelectItem>
              <SelectItem value="docs">Documentary</SelectItem>
            </Select>
          </Field>
        </Demo>
      </Section>
      <Section
        title="Joined and raised"
        note="A Select works inside InputGroup like any other piece, and takes shadow and the pill shape like Input and Button."
      >
        <Demo title="Number and unit">
          <Field label="Skip intro after">
            <InputGroup>
              <Input type="number" min={0} max={600} defaultValue="30" aria-label="Amount" />
              <Select defaultValue="s" aria-label="Unit">
                <SelectItem value="s">seconds</SelectItem>
                <SelectItem value="m">minutes</SelectItem>
              </Select>
            </InputGroup>
          </Field>
        </Demo>
        <Demo title="Pill with shadow">
          <Select
            shape="pill"
            shadow
            defaultValue="headphones"
            icon={Headphones}
            aria-label="Output"
          >
            <SelectItem value="headphones">Headphones</SelectItem>
            <SelectItem value="speakers">Speakers</SelectItem>
            <SelectItem value="tv">TV</SelectItem>
          </Select>
        </Demo>
      </Section>
      <Section
        title="In a form"
        note="Inside a Field with a name, Select takes part in Form like an Input: required is checked on submit, the error slides in, and the value is sent under its name."
      >
        <Demo title="Required choice" wide>
          <Form onFormSubmit={(v) => setSent(String(v.speed))}>
            <Field
              name="speed"
              label="Transcode speed"
              messages={{ valueMissing: 'Choose a speed.' }}
            >
              <Select required placeholder="Choose a speed" icon={Gauge}>
                <SelectItem value="fast">Fast</SelectItem>
                <SelectItem value="balanced">Balanced</SelectItem>
                <SelectItem value="small">Smallest file</SelectItem>
              </Select>
            </Field>
            <FormActions>
              <Button type="submit">Save</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">Saved: {sent}.</p>}
          </Form>
        </Demo>
        <Demo title="States" wide>
          <div className="in-grid">
            <Field label="Disabled" disabled>
              <Select defaultValue="1080">{QUALITY}</Select>
            </Field>
            <Field label="Read-only">
              <Select readOnly defaultValue="1080">
                {QUALITY}
              </Select>
            </Field>
            <Field label="Wrong" error="That quality isn't available on this server.">
              <Select defaultValue="2160">{QUALITY}</Select>
            </Field>
          </div>
        </Demo>
      </Section>
    </>
  );
};
SelectPage.displayName = 'SelectPage';

export { SelectPage };
