import { Bell, Globe, Moon, MoreHorizontal, Subtitles } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { HoverHighlight } from '@ValenceLabs/core/components/HoverHighlight/HoverHighlight';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListFact } from '@ValenceLabs/core/components/ListFact/ListFact';
import { ListGroup } from '@ValenceLabs/core/components/ListGroup/ListGroup';
import { ListHeading } from '@ValenceLabs/core/components/ListHeading/ListHeading';
import { ListNote } from '@ValenceLabs/core/components/ListNote/ListNote';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { useSlidingHighlight } from '@ValenceLabs/core/functions/useSlidingHighlight';

const Settings = () => (
  <List>
    <ListRow
      icon={Moon}
      title="Autoplay next episode"
      description="Starts the next one after a short countdown."
    >
      <Switch label="Autoplay next episode" hideLabel defaultChecked />
    </ListRow>
    <ListRow
      icon={Subtitles}
      title="Subtitle language"
      description="Used when a film has more than one."
    >
      <Select defaultValue="en" size="sm">
        <SelectItem value="en">English</SelectItem>
        <SelectItem value="fr">French</SelectItem>
        <SelectItem value="ja">Japanese</SelectItem>
      </Select>
    </ListRow>
    <ListRow
      icon={Bell}
      title="Notifications"
      description="New episodes, finished downloads and failed scans."
      marked
    >
      <Button size="sm" variant="secondary">
        Choose…
      </Button>
    </ListRow>
    <ListRow
      icon={Globe}
      title="Remote access"
      description="Watch away from home through valence.app."
    >
      <Switch label="Remote access" hideLabel />
    </ListRow>
  </List>
);
Settings.displayName = 'Settings';

const SONGS = ['Granite', 'Alkaline', 'The Summoning', 'Vore', 'Euclid'];

const Gliding = () => {
  const { containerRef, rect, follow, clear } = useSlidingHighlight();
  return (
    <div
      ref={containerRef}
      className="relative isolate flex flex-col"
      onPointerOver={follow}
      onPointerLeave={clear}
    >
      <HoverHighlight rect={rect} />
      {SONGS.map((song, at) => (
        <div key={song} data-highlight={song} className="relative flex gap-4 px-3 py-2.5 text-sm">
          <span className="w-4 text-muted tabular-nums">{at + 1}</span>
          {song}
        </div>
      ))}
    </div>
  );
};

const ListPage = () => (
  <>
    <Section
      title="List"
      note="A List stacks rows with a hairline between them and nothing around them, so a panel reads as one thing rather than a column of cards. A ListRow says one setting in two lines and is answered on the right; when the list is narrow the control moves beneath the words rather than squeezing them a word wide, though a switch is small enough to stay beside them, and inline keeps any control there for a short row such as a person in a list. media leads a row with something of its own, such as an Avatar. The row itself isn't pressable, so there's one press target per row; marked puts a small dot after the title for a setting that wants attention. ListGroup is a setting answered in several fields, side by side where there's room, as a fieldset. ListFact, ListHeading and ListNote make an information card: facts quietly labelled at the start with values at the end, a heading line, and a note qualifying them."
    >
      <Demo title="Settings in a card" wide>
        <Card title="Playback" className="ls-card">
          <Settings />
        </Card>
      </Demo>
      <Demo title="Inset, running to a flush card’s edges" wide>
        <Card title="Mail" padding="none" className="ls-card">
          <List inset>
            <ListRow title="Send email" description="For invitations and password resets.">
              <Switch label="Send email" hideLabel defaultChecked />
            </ListRow>
            <ListGroup title="Mail server" description="Where Valence sends from.">
              <Field label="Host">
                <Input placeholder="smtp.example.com" />
              </Field>
              <Field label="Port">
                <Input placeholder="587" inputMode="numeric" />
              </Field>
              <Field label="Security">
                <Select defaultValue="tls">
                  <SelectItem value="tls">STARTTLS</SelectItem>
                  <SelectItem value="ssl">SSL</SelectItem>
                  <SelectItem value="none">None</SelectItem>
                </Select>
              </Field>
            </ListGroup>
            <ListRow title="Test it" description="Sends one email to you.">
              <Button size="sm" variant="secondary">
                Send a test
              </Button>
            </ListRow>
          </List>
        </Card>
      </Demo>
      <Demo title="People, with an avatar leading and the controls kept inline" wide>
        <Card title="Watch party" className="ls-narrow">
          <List>
            <ListRow
              inline
              media={
                <Avatar name="Marnie" colour="var(--color-accent)" tooltip={false} size="sm" />
              }
              title="Marnie (you)"
              description="Host · Keeping time"
            >
              <Badge tone="quiet" soft icon={null}>
                Paused
              </Badge>
            </ListRow>
            <ListRow
              inline
              media={<Avatar name="Kenji Mori" tooltip={false} size="sm" />}
              title="Kenji Mori"
              description="Guest · 8.7s behind"
            >
              <Badge tone="success" soft icon={null}>
                Watching
              </Badge>
              <Button
                variant="subtle"
                size="xs"
                icon={MoreHorizontal}
                label="Actions for Kenji Mori"
              />
            </ListRow>
            <ListRow
              inline
              media={<Avatar name="Omar Haddad" tooltip={false} size="sm" />}
              title="Omar Haddad"
              description="Guest"
            >
              <Badge tone="warning" soft icon={null}>
                Not watching
              </Badge>
              <Button
                variant="subtle"
                size="xs"
                icon={MoreHorizontal}
                label="Actions for Omar Haddad"
              />
            </ListRow>
          </List>
        </Card>
      </Demo>
      <Demo title="Narrow, as on a phone" wide>
        <Card title="Playback" className="ls-narrow">
          <Settings />
        </Card>
      </Demo>
      <Demo title="An information card" wide>
        <div className="ls-facts">
          <Card look="raised" padding="sm">
            <ListHeading>Read 2 minutes ago</ListHeading>
            <ListFact label="Resolution">3840 × 2160</ListFact>
            <ListFact label="Video">HEVC Main 10 · HDR10</ListFact>
            <ListFact label="Audio">TrueHD 7.1 Atmos</ListFact>
            <ListFact label="Size">18.4 GB</ListFact>
            <ListNote>Plays directly on the living room TV; phones get a 1080p transcode.</ListNote>
          </Card>
          <Card look="raised" padding="sm">
            <ListHeading>Tuesday, 21:00</ListHeading>
            <ListFact label="Streams" swatch="var(--color-info)">
              4
            </ListFact>
            <ListFact label="Transcodes" swatch="var(--color-attention)">
              2
            </ListFact>
            <ListFact label="Bandwidth" swatch="var(--color-success)">
              38 Mb/s
            </ListFact>
          </Card>
        </div>
      </Demo>
    </Section>
    <Section
      title="Gliding highlight"
      note="useSlidingHighlight measures the row marked data-highlight under the pointer, and HoverHighlight glides one soft fill to it, so a long list of tracks lights up as one moving shape rather than row by row. It jumps for somebody who asked for less movement."
    >
      <Demo title="Tracks" wide>
        <Gliding />
      </Demo>
    </Section>
  </>
);
ListPage.displayName = 'ListPage';

export { ListPage };
