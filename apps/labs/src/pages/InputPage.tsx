import { At, Copy, X, Eye, EyeClosed, Globe, Link, Lock, Search } from '@keyline-icons/react';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Combobox } from '@ValenceLabs/core/components/Combobox/Combobox';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';

const GENRES = [
  { value: 'sci-fi', label: 'Sci-fi' },
  { value: 'drama', label: 'Drama' },
  { value: 'thriller', label: 'Thriller' },
  { value: 'comedy', label: 'Comedy' },
  { value: 'animation', label: 'Animation' },
];

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

const InputPage = () => {
  const [query, setQuery] = useState('Arrival');
  const [shown, setShown] = useState(false);
  return (
    <>
      <Section
        title="Sizes"
        note="Inputs share Button's five heights and its corner rounding, so a field and a button in the same row line up exactly."
      >
        <Demo title="Next to a button of the same size" wide>
          <div className="in-stack">
            {SIZES.map((size) => (
              <Row key={size}>
                <Input size={size} placeholder={`Size ${size}`} aria-label={`Size ${size}`} />
                <Button size={size} variant="secondary">
                  Save
                </Button>
              </Row>
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="Inside the box"
        note="shadow gives an input the same raised glow as a shadow Button, and focus draws the same ring Button does, from shared tokens. An icon at the start, a unit at the end, and small buttons at the end, such as clear, reveal or copy. The icon turns from muted to full colour once the field has focus or text."
      >
        <Demo title="Search, rounded and pill">
          <div className="in-stack">
            <Input
              icon={Search}
              placeholder="Search your library"
              aria-label="Search"
              value={query}
              onValueChange={(v) => setQuery(v)}
              end={
                query === '' ? undefined : (
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={X}
                    label="Clear search"
                    onClick={() => setQuery('')}
                  />
                )
              }
            />
            <Input shape="pill" icon={Search} placeholder="Search" aria-label="Search, pill" />
            <Input
              shape="pill"
              shadow
              icon={Search}
              placeholder="Raised, like a shadow button"
              aria-label="Search, raised"
            />
          </div>
        </Demo>
        <Demo title="Units, links and code">
          <div className="in-stack">
            <Input
              type="number"
              min={0}
              max={10}
              defaultValue="8"
              unit="/ 10"
              aria-label="Rating out of 10"
              inputMode="numeric"
            />
            <Input icon={Globe} defaultValue="valence.media" unit=".local" aria-label="Host" />
            <Input
              code
              defaultValue="sk_live_51Nx…"
              readOnly
              aria-label="Key"
              end={<Button size="xs" variant="ghost" icon={Copy} label="Copy" />}
            />
          </div>
        </Demo>
        <Demo title="Password with reveal">
          <Input
            icon={Lock}
            type={shown ? 'text' : 'password'}
            defaultValue="correct horse"
            aria-label="Password"
            end={
              <Button
                size="xs"
                variant="ghost"
                icon={shown ? EyeClosed : Eye}
                label={shown ? 'Hide password' : 'Show password'}
                pressed={shown}
                onClick={() => setShown(!shown)}
              />
            }
          />
        </Demo>
      </Section>
      <Section
        title="Restricted"
        note="An input with min and max won't take a keystroke that would go past max, and anything under min is raised to it when you leave. allow takes a pattern the whole value must match, so characters that don't fit never appear: digits only, a length cap, a format."
      >
        <Demo title="Numbers in a range">
          <div className="in-stack">
            <Input
              type="number"
              min={0}
              max={10}
              placeholder="0 to 10"
              unit="/ 10"
              aria-label="Score out of 10"
              inputMode="numeric"
            />
            <Input
              type="number"
              min={1}
              max={100}
              placeholder="1 to 100"
              unit="%"
              aria-label="Volume"
              inputMode="numeric"
            />
          </div>
        </Demo>
        <Demo title="Only some characters">
          <div className="in-stack">
            <Input
              allow={/^\d{0,4}$/}
              inputMode="numeric"
              placeholder="4-digit PIN"
              aria-label="PIN"
            />
            <Input allow={/^[a-z0-9-]*$/} placeholder="lower-case-slug" aria-label="Slug" />
            <Input
              allow={/^#?[0-9a-fA-F]{0,6}$/}
              code
              placeholder="#456af6"
              aria-label="Hex colour"
            />
          </div>
        </Demo>
      </Section>
      <Section
        title="Bare and inset"
        note="look='bare' draws no box, only a line underneath that darkens on focus, for a field on a surface of its own such as a title being renamed; at xl it uses the display face. look='inset' draws nothing at all, for a field sitting inside a box something else draws, such as the chips of a tag field, which then shows the focus ring for it."
      >
        <Demo title="Bare">
          <div className="in-stack">
            <Input look="bare" size="xl" defaultValue="Arrival" aria-label="Title" />
            <Input
              look="bare"
              icon={Search}
              placeholder="Search settings"
              aria-label="Search settings"
            />
          </div>
        </Demo>
        <Demo title="Inset, as a tag box">
          <Combobox
            multiple
            creatable
            aria-label="Genres"
            placeholder="Add a genre"
            defaultValue={['sci-fi', 'drama']}
            options={GENRES}
          />
        </Demo>
      </Section>
      <Section
        title="States"
        note="Hover darkens the edge. Focus draws the edge in text colour with a soft ring. A wrong answer turns the edge red, read-only and disabled fill the box with a wash, and disabled also mutes the text."
      >
        <Demo title="Every state" wide>
          <div className="in-grid">
            <Field label="Default">
              <Input placeholder="Placeholder" />
            </Field>
            <Field label="Filled">
              <Input defaultValue="Dune Part Two" />
            </Field>
            <Field label="Wrong" error="That address has no @ in it.">
              <Input icon={At} defaultValue="marques.example.com" />
            </Field>
            <Field label="Read-only">
              <Input icon={Link} defaultValue="https://valence.media/s/8fk2" readOnly />
            </Field>
            <Field label="Disabled" disabled>
              <Input defaultValue="Can't change this" />
            </Field>
            <Field label="Disabled, empty" disabled>
              <Input placeholder="Nothing here" />
            </Field>
          </div>
        </Demo>
      </Section>
    </>
  );
};
InputPage.displayName = 'InputPage';

export { InputPage };
