import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { SharedTimeline } from '@ValenceLabs/core/components/SharedTimeline/SharedTimeline';

const LENGTH = 116 * 60;

const PEOPLE = [
  { id: 'amara', name: 'Amara', drift: 0 },
  { id: 'jonas', name: 'Jonas', drift: -1.5 },
  { id: 'priya', name: 'Priya', drift: 0.6 },
  { id: 'theo', name: 'Theo', drift: -340 },
];

const CROWD = [
  'Amara',
  'Jonas',
  'Priya',
  'Theo',
  'Sofia',
  'Mateo',
  'Leila',
  'Kenji',
  'Ines',
  'Ruth',
];

/**
 * Writes a number of seconds the way a player shows it.
 *
 * @param seconds - How far along.
 * @returns Hours, minutes and seconds.
 */
const clock = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60)
    .toString()
    .padStart(hours > 0 ? 2 : 1, '0');
  const rest = (whole % 60).toString().padStart(2, '0');

  return hours > 0 ? `${hours.toString()}:${minutes}:${rest}` : `${minutes}:${rest}`;
};

const face = (name: string) => <Avatar name={name} className="[--size:28px]" />;

const Playing = () => {
  const [at, setAt] = useState(2412);

  useEffect(() => {
    const ticking = setInterval(() => {
      setAt((was) => (was + 1) % LENGTH);
    }, 1000);

    return () => {
      clearInterval(ticking);
    };
  }, []);

  return (
    <SharedTimeline
      label="Where everybody is"
      durationSeconds={LENGTH}
      inSyncSeconds={3}
      filledSeconds={at}
      elapsed={clock(at)}
      total={clock(LENGTH)}
      status={
        <Badge size="sm" soft tone="warning">
          Theo is 5:40 behind
        </Badge>
      }
      people={PEOPLE.map((person) => ({
        id: person.id,
        name: person.name,
        atSeconds: at + person.drift,
        label: `${person.name}, at ${clock(at + person.drift)}`,
        face: face(person.name),
      }))}
      className="w-full"
    />
  );
};

Playing.displayName = 'Playing';

const SharedTimelinePage = () => (
  <Section
    title="SharedTimeline"
    note="A SharedTimeline is a title's progress bar with everybody watching it together on it, as in a watch party. Each person's face sits at the point they have reached and glides along with the reports of where they are, one a second. People at about the same point gather into an overlapping group; resting the pointer over a group fans it out with a little spring so every face can be seen, and it gathers again after. Somebody far from the rest is lifted a touch above the line. A group of more than six folds into its first member and a count that names the rest. The time so far and the length sit beneath, with anything said between them. With less motion asked for, faces move at once rather than gliding."
  >
    <Demo title="A party watching together" wide>
      <Playing />
    </Demo>
    <Demo title="Everybody in step" wide>
      <SharedTimeline
        label="Where everybody is"
        durationSeconds={LENGTH}
        filledSeconds={1800}
        elapsed={clock(1800)}
        total={clock(LENGTH)}
        status={
          <Badge size="sm" soft tone="success">
            In sync
          </Badge>
        }
        people={PEOPLE.slice(0, 3).map((person) => ({
          id: person.id,
          name: person.name,
          atSeconds: 1800,
          label: `${person.name}, at ${clock(1800)}`,
          face: face(person.name),
        }))}
        className="w-full"
      />
    </Demo>
    <Demo title="A crowd that folds into a count" wide>
      <SharedTimeline
        label="Where everybody is"
        durationSeconds={LENGTH}
        filledSeconds={4200}
        elapsed={clock(4200)}
        total={clock(LENGTH)}
        people={CROWD.map((name) => ({
          id: name,
          name,
          atSeconds: 4200,
          label: `${name}, at ${clock(4200)}`,
          face: face(name),
        }))}
        className="w-full"
      />
    </Demo>
  </Section>
);

SharedTimelinePage.displayName = 'SharedTimelinePage';

export { SharedTimelinePage };
