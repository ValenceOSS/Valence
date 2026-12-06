import { useEffect, useState } from 'react';
import { useReducedMotionConfig } from 'motion/react';
import { Badge } from '@ValenceUI/Badge';
import { SharedTimeline } from '@ValenceUI/SharedTimeline';
import { cn } from '@ValenceUI/cn';
import { useStepCycle } from '@ValenceLanding/components/HomePage/useStepCycle';

const DURATION_S = 3120;

const START_S = 1450;

const TOGETHER_WITHIN_S = 5;

const DRIFT_S = 520;

const PHASE_STAYS_MS = 2600;

const PEOPLE = [
  { id: 'maya', name: 'Maya', colour: 'bg-[#396bff]' },
  { id: 'ruth', name: 'Ruth', colour: 'bg-[#f0a43c]' },
  { id: 'jo', name: 'Jo', colour: 'bg-[#3fbf7f]' },
] as const;

/**
 * Formats a number of seconds as minutes and seconds.
 *
 * @param seconds - How many.
 * @returns The time as m:ss.
 */
const clock = (seconds: number): string =>
  `${Math.floor(seconds / 60).toString()}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')}`;

/**
 * A watch party on Valence's own shared timeline: three people playing together, one of them
 * drifting away now and then and coming back, with the badge saying whether they are together.
 */
const PartyVisual = () => {
  const isStill = useReducedMotionConfig() === true;
  const [atSeconds, setAtSeconds] = useState(START_S);
  const { active } = useStepCycle(2, PHASE_STAYS_MS, !isStill);
  const isApart = !isStill && active === 1;

  useEffect(() => {
    if (isStill) {
      return undefined;
    }

    const ticking = window.setInterval(() => {
      setAtSeconds((now) => (now >= DURATION_S - 60 ? START_S : now + 1));
    }, 1000);

    return () => {
      window.clearInterval(ticking);
    };
  }, [isStill]);

  return (
    <div className="w-72 rounded-2xl border border-[var(--surface-line)] bg-[var(--frame-panel)] px-4 pb-3 pt-7">
      <SharedTimeline
        label="Where everybody is"
        durationSeconds={DURATION_S}
        inSyncSeconds={TOGETHER_WITHIN_S}
        filledSeconds={atSeconds}
        elapsed={clock(atSeconds)}
        total={clock(DURATION_S)}
        status={
          <Badge size="sm" tone={isApart ? 'warning' : 'success'}>
            {isApart ? 'Ruth is behind' : 'Watching together'}
          </Badge>
        }
        people={PEOPLE.map((person) => {
          const at = person.id === 'ruth' && isApart ? atSeconds - DRIFT_S : atSeconds;

          return {
            id: person.id,
            atSeconds: at,
            name: person.name,
            label: `${person.name} at ${clock(at)}`,
            face: (
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full text-[0.6875rem] font-bold text-white',
                  person.colour,
                )}
              >
                {person.name.slice(0, 1)}
              </span>
            ),
          };
        })}
      />
    </div>
  );
};

PartyVisual.displayName = 'PartyVisual';

export { PartyVisual };
