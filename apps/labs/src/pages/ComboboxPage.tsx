import { Book, Globe, Laptop, Monitor, Smartphone, Tag, Tv, User } from '@keyline-icons/react';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Combobox } from '@ValenceLabs/core/components/Combobox/Combobox';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const LANGUAGES = [
  'Arabic',
  'Chinese',
  'Danish',
  'Dutch',
  'English',
  'Finnish',
  'French',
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
  'Welsh',
].map((l) => ({ value: l.toLowerCase(), label: l }));

const DEVICES = [
  { value: 'tv', label: 'Apple TV', icon: Tv, detail: 'Living room' },
  { value: 'mac', label: 'MacBook Pro', icon: Laptop, detail: 'This Mac' },
  { value: 'phone', label: 'iPhone', icon: Smartphone, detail: 'Marques’s' },
  { value: 'display', label: 'Studio Display', icon: Monitor, detail: 'Offline', disabled: true },
];

const GENRES = [
  'Action',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Romance',
  'Sci-fi',
  'Thriller',
  'War',
  'Western',
].map((g) => ({ value: g.toLowerCase(), label: g }));

const TAGS = [
  { value: 'favourite', label: 'favourite', detail: '128' },
  { value: 'rewatch', label: 'rewatch', detail: '41' },
  { value: 'kids', label: 'kids', detail: '22' },
  { value: '4k-hdr', label: '4k-hdr', detail: '9' },
];

const PEOPLE = [
  'Amy Adams',
  'Jeremy Renner',
  'Forest Whitaker',
  'Denis Villeneuve',
  'Timothée Chalamet',
  'Zendaya',
  'Rebecca Ferguson',
  'Florence Pugh',
].map((p) => ({ value: p, label: p }));

const ComboboxPage = () => {
  const [lang, setLang] = useState<string | null>('english');
  const [genres, setGenres] = useState<string[]>(['sci-fi', 'drama']);
  const [tags, setTags] = useState<string[]>(['rewatch']);
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="One choice, found by typing"
        note="Combobox is Base UI's Combobox: a Select you can type into. The box is Input's; the list is the Dropdown's, with the same highlight, grow and rise. Typing filters the options and highlights the first match, so Enter picks it. The × clears the choice and the arrows open the whole list. Use Select for short lists and Combobox for long ones."
      >
        <Demo title="Language">
          <Field label="Audio language">
            <Combobox
              options={LANGUAGES}
              value={lang}
              onValueChange={setLang}
              placeholder="Type a language"
              icon={Globe}
            />
          </Field>
        </Demo>
        <Demo title="With icons and details">
          <Field label="Play on">
            <Combobox options={DEVICES} defaultValue="tv" placeholder="Search devices" />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Several, as chips"
        note="multiple keeps each choice as a chip in the box, with its own ×. Backspace in the empty field takes off the last chip; arrow keys move between chips. The list stays open while you pick."
      >
        <Demo title="Genres" wide>
          <Field label="Genres" description={`${genres.length} chosen`}>
            <Combobox
              multiple
              options={GENRES}
              value={genres}
              onValueChange={setGenres}
              placeholder="Add a genre"
              icon={Book}
            />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Adding what isn't listed"
        note="creatable offers “Add …” at the bottom when what you typed isn't an option, so a list of suggestions can still take something new. The details show how often each tag is used."
      >
        <Demo title="Tags" wide>
          <Field label="Tags">
            <Combobox
              multiple
              creatable
              options={TAGS}
              value={tags}
              onValueChange={setTags}
              placeholder="Add a tag"
              icon={Tag}
            />
          </Field>
        </Demo>
        <Demo title="One person, or someone new">
          <Field label="Director">
            <Combobox creatable options={PEOPLE} placeholder="Search people" icon={User} />
          </Field>
        </Demo>
      </Section>
      <Section
        title="In a form, and states"
        note="With a name, Combobox takes part in Form like Select: required is checked on submit and the chosen value is sent under its name."
      >
        <Demo title="Required">
          <Form onFormSubmit={(v) => setSent(String(v.country))}>
            <Field
              name="country"
              label="Metadata language"
              messages={{ valueMissing: 'Choose a language.' }}
            >
              <Combobox name="country" required options={LANGUAGES} placeholder="Type a language" />
            </Field>
            <FormActions>
              <Button type="submit">Save</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">Saved: {sent}.</p>}
          </Form>
        </Demo>
        <Demo title="States">
          <div className="in-stack">
            <Field label="Disabled" disabled>
              <Combobox disabled options={LANGUAGES} defaultValue="french" />
            </Field>
            <Field label="Read-only">
              <Combobox readOnly options={LANGUAGES} defaultValue="french" />
            </Field>
            <Field label="Pill with shadow">
              <Combobox shape="pill" shadow options={LANGUAGES} placeholder="Search" icon={Globe} />
            </Field>
          </div>
        </Demo>
      </Section>
    </>
  );
};
ComboboxPage.displayName = 'ComboboxPage';

export { ComboboxPage };
