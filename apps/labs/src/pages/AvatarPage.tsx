import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarCount } from '@ValenceLabs/core/components/AvatarCount/AvatarCount';
import { AvatarGroup } from '@ValenceLabs/core/components/AvatarGroup/AvatarGroup';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { PROFILE } from '@ValenceLabsSite/pages/media/PROFILE';

const picture = (from: string, to: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="26" r="11" fill="rgba(255,255,255,.55)"/><ellipse cx="32" cy="58" rx="20" ry="15" fill="rgba(255,255,255,.55)"/></svg>`)}`;

const PEOPLE = [
  { name: 'Maya Okafor', src: picture('#f2a65a', '#b3452c') },
  { name: 'Theo Lindqvist', src: null },
  { name: 'Ana Ruiz', src: picture('#7aa7f0', '#3a3f9e') },
  { name: 'Jun Park', src: null },
  { name: 'Sam', src: null },
  { name: 'Priya Natarajan', src: null },
  { name: 'Leo Brandt', src: null },
];

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

const AvatarPage = () => (
  <Section
    title="Avatar"
    note="Avatar is built on Base UI's Avatar. It draws a person or a server as their picture, or their initials on their colour until the picture loads or where there's none. Without a colour given, one is picked from the name, so the same person always gets the same one, and the initials turn dark or light to read on it. Since the name isn't shown, it's named on hover, which tooltips are for. status adds a dot at the foot (online, away, busy, offline), count a number at the top, and badge any Badge in that corner; each is said along with the name. People are round; servers are squircles. AvatarGroup overlaps a row of them; pointing at one eases everything after it to the right, so the one you're on shows whole, and moving along swaps each name in at once; AvatarCount ends the row with how many more."
  >
    <Demo title="Sizes" wide>
      <div className="av-row">
        {SIZES.map((size) => (
          <Avatar key={size} name="Maya Okafor" src={PEOPLE[0]?.src} size={size} />
        ))}
      </div>
      <div className="av-row">
        {SIZES.map((size) => (
          <Avatar key={size} name="Theo Lindqvist" size={size} />
        ))}
      </div>
    </Demo>
    <Demo title="Initials, picked colours, and a picture that fails" wide>
      <div className="av-row">
        {PEOPLE.map((person) => (
          <Avatar key={person.name} name={person.name} src={person.src} size="lg" />
        ))}
        <Avatar name="Broken Picture" src="/missing-face.png" size="lg" />
      </div>
    </Demo>
    <Demo title="Status, counts and badges" wide>
      <div className="av-row">
        <Avatar name="Maya Okafor" src={PEOPLE[0]?.src} size="lg" status="online" />
        <Avatar name="Theo Lindqvist" size="lg" status="away" />
        <Avatar name="Ana Ruiz" src={PEOPLE[2]?.src} size="lg" status="busy" />
        <Avatar name="Jun Park" size="lg" status="offline" />
        <Avatar name="Priya Natarajan" size="lg" count={3} countLabel="3 requests" />
        <Avatar name="Leo Brandt" size="lg" count={128} countLabel="128 unread" status="online" />
        <Avatar
          name="Office NAS"
          shape="squircle"
          size="lg"
          badge={<Badge tone="success" label="Shared with you" />}
        />
        <Avatar
          name="Kai's server"
          shape="squircle"
          size="lg"
          status="offline"
          statusLabel="Unreachable"
        />
      </div>
      <div className="av-row">
        <Avatar name="Maya Okafor" src={PEOPLE[0]?.src} size="sm" status="online" />
        <Avatar name="Theo Lindqvist" size="md" status="busy" count={2} />
        <Avatar name="Ana Ruiz" src={PEOPLE[2]?.src} size="xl" status="online" count={9} />
      </div>
    </Demo>
    <Demo title="Watching together" wide>
      <div className="av-cards">
        <Card
          look="raised"
          title="Living room"
          actions={
            <Badge tone="success" soft>
              Playing
            </Badge>
          }
        >
          <p className="av-what">Arrival · 1:12:40 of 1:56:00</p>
          <AvatarGroup label="Watching" size="sm">
            {PEOPLE.slice(0, 4).map((person) => (
              <Avatar key={person.name} name={person.name} src={person.src} size="sm" />
            ))}
            <AvatarCount count={3} label="Sam, Priya Natarajan and Leo Brandt" size="sm" />
          </AvatarGroup>
        </Card>
        <Card look="raised" title="Who's watching">
          <ul className="av-people">
            {PEOPLE.slice(0, 4).map((person) => (
              <li key={person.name}>
                <Avatar name={person.name} src={person.src} tooltip={false} />
                <span>{person.name}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Demo>
    <Demo title="Which server it comes from" wide>
      <div className="av-posters">
        {[
          { film: 'Dune: Part Two', server: "Kai's server", tint: '#c98a4b' },
          { film: 'Arrival', server: 'Office NAS', tint: '#8fa3b5' },
          { film: 'Sicario', server: 'Zoë', tint: '#c2a36b' },
        ].map((item) => (
          <div key={item.film} className="av-poster">
            <span style={{ background: `linear-gradient(160deg,${item.tint},#141414)` }} />
            <Avatar name={item.server} shape="squircle" size="sm" className="av-origin" />
            <p>{item.film}</p>
          </div>
        ))}
      </div>
    </Demo>
    <Demo title="A photo, and in the profile pill" wide>
      <div className="av-row">
        {SIZES.map((size) => (
          <Avatar key={size} name={PROFILE.name} src={PROFILE.src} size={size} />
        ))}
        <Button size="lg" shape="pill" avatar={PROFILE}>
          {PROFILE.name}
        </Button>
        <Button shape="pill" avatar={{ name: 'Ana Ruiz', src: PEOPLE[2]?.src ?? null }}>
          Ana
        </Button>
        <Button shape="pill" avatar={{ name: 'Jun Park' }}>
          Jun
        </Button>
      </div>
    </Demo>
  </Section>
);
AvatarPage.displayName = 'AvatarPage';

export { AvatarPage };
