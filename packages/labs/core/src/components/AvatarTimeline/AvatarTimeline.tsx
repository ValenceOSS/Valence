import { useState } from 'react';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { AvatarCount } from '@ValenceLabs/core/components/AvatarCount/AvatarCount';
import { AvatarGroup } from '@ValenceLabs/core/components/AvatarGroup/AvatarGroup';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { cn } from '@ValenceLabs/core/functions/cn';
import { useElementWidth } from '@ValenceLabs/core/functions/useElementWidth';
import { FACE_SIZES } from './FACE_SIZES';
import { placeFaces } from './placeFaces';
import type { AvatarTimelineProps } from './AvatarTimeline.types';

const SECONDS_BETWEEN_REPORTS = 1;

const CROWD_FACES = 3;

const CROWD_OVERLAP_PX = 8;

const FACE_ABOVE_BAR_PX = 12;

const REACHES_ABOVE_BAR_PX = FACE_ABOVE_BAR_PX + FACE_SIZES.face + FACE_SIZES.fannedLift + 4;

const GLIDES = `left ${SECONDS_BETWEEN_REPORTS.toString()}s linear`;

const SPRINGS = 'var(--bounce-dur) var(--bounce-ease)';

/**
 * Says how far along a title something is, as a share of the bar.
 *
 * @param seconds - Where it is.
 * @param durationSeconds - How long the title is.
 * @returns How far along, from 0 to 1.
 */
const shareAlong = (seconds: number, durationSeconds: number): number =>
  Math.min(Math.max(seconds / Math.max(durationSeconds, 1), 0), 1);

/**
 * Names everybody a folded group holds, in the reader's own way of listing.
 *
 * @param names - Who is folded away.
 * @returns The sentence read out for the count.
 */
const alsoHere = (names: readonly string[]): string =>
  `Also here: ${new Intl.ListFormat('en', { type: 'conjunction' }).format(names)}`;

/**
 * A title's timeline with everybody watching it together on it: how far it has played, a face for
 * each person at the point they have reached, gliding along as their places are reported, and the
 * time so far and in all beneath. People at about the same point gather, overlapping, and the group
 * a pointer rests over fans out so every face can be seen; a big group folds into a count.
 *
 * @param label - What the timeline is, read out for it.
 * @param durationSeconds - How long the title is.
 * @param inSyncSeconds - How far apart two people may be and still count as together.
 * @param filledSeconds - How far the bar is filled.
 * @param people - Who is watching, where each has reached, and the picture and colour of their avatar.
 * @param elapsed - The time so far, as written beneath the start.
 * @param total - The title's length, as written beneath the end.
 * @param status - Anything said between the two times.
 * @param alsoHereLabel - What a folded group's count is read out as, given who it holds.
 * @param className - Extra classes for the caller's own layout.
 */
const AvatarTimeline = ({
  label,
  durationSeconds,
  inSyncSeconds = 0,
  filledSeconds,
  people,
  elapsed,
  total,
  status,
  alsoHereLabel = alsoHere,
  className,
}: AvatarTimelineProps) => {
  const { ref: bar, width } = useElementWidth<HTMLDivElement>();
  const isMeasured = width !== null && width > 0;
  const [fanned, setFanned] = useState<string | null>(null);
  const [settling, setSettling] = useState<string | null>(null);
  const fan = (key: string | null) => {
    if (key !== fanned) {
      setSettling(key ?? fanned);
      setFanned(key);
    }
  };
  const { faces: placed, groups } = placeFaces(
    people,
    durationSeconds,
    width ?? 0,
    fanned,
    inSyncSeconds,
  );
  const crowded = new Set(
    isMeasured ? groups.filter((group) => group.more > 0).map((group) => group.key) : [],
  );
  const groupUnder = (clientX: number, clientY: number): string | null => {
    const box = bar.current?.getBoundingClientRect();

    if (box === undefined) {
      return null;
    }

    const x = clientX - box.left;
    const above = box.top - clientY;

    if (above < -4 || above > REACHES_ABOVE_BAR_PX) {
      return null;
    }

    return (
      groups.find(
        (group) => group.size > 1 && group.more === 0 && Math.abs(x - group.x) <= group.reach,
      )?.key ?? null
    );
  };

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('v-avatar-timeline flex flex-col gap-2', className)}
    >
      <div
        className="pt-14"
        data-fanned={fanned ?? ''}
        onPointerMove={(event) => {
          fan(groupUnder(event.clientX, event.clientY));
        }}
        onPointerLeave={() => {
          fan(null);
        }}
      >
        <div ref={bar} className="relative w-full">
          <Progress
            label={label}
            value={Math.min(Math.max(filledSeconds, 0), durationSeconds)}
            max={durationSeconds}
            thin
            full
          />
          {people.map((person, index) => {
            const place = placed[index];
            const left =
              !isMeasured || place === undefined
                ? `${(shareAlong(person.atSeconds, durationSeconds) * 100).toString()}%`
                : `${place.x.toString()}px`;
            const offset = isMeasured ? (place?.offset ?? 0) : 0;
            const isHidden =
              place?.isFolded === true || (place !== undefined && crowded.has(place.group));

            return (
              <span
                key={person.id}
                data-folded={isHidden ? '' : undefined}
                className="absolute bottom-3 opacity-100 data-folded:pointer-events-none data-folded:opacity-0 motion-reduce:transition-none!"
                aria-hidden={isHidden ? true : undefined}
                style={{
                  zIndex: people.length - index,
                  left,
                  translate: `calc(-50% + ${offset.toString()}px) ${(-(place?.lift ?? 0)).toString()}px`,
                  transition: [
                    place?.group === settling ? `left ${SPRINGS}` : GLIDES,
                    `translate ${SPRINGS}`,
                    `opacity ${SPRINGS}`,
                  ].join(', '),
                }}
                onTransitionEnd={(event) => {
                  if (event.propertyName === 'left' && place?.group === settling) {
                    setSettling(null);
                  }
                }}
              >
                <Tooltip label={person.label}>
                  <span
                    role="img"
                    aria-label={person.label}
                    className="block rounded-full [box-shadow:0_0_0_2px_var(--color-raised)] [corner-shape:round]"
                  >
                    <span aria-hidden="true" className="block">
                      <Avatar
                        name={person.name}
                        src={person.picture ?? null}
                        colour={person.colour}
                        tooltip={false}
                      />
                    </span>
                  </span>
                </Tooltip>
              </span>
            );
          })}
          {isMeasured &&
            groups
              .filter((group) => group.more > 0)
              .map((group) => {
                const crowd = [group.key, ...group.folded].flatMap((id) =>
                  people.filter((person) => person.id === id),
                );
                const shown = crowd.slice(0, CROWD_FACES);
                const rest = crowd.slice(CROWD_FACES);
                const pieces = shown.length + (rest.length > 0 ? 1 : 0);
                const across =
                  FACE_SIZES.face + (pieces - 1) * (FACE_SIZES.face - CROWD_OVERLAP_PX);
                const left = Math.min(
                  Math.max(group.x, across / 2),
                  Math.max(across / 2, width - across / 2),
                );

                return (
                  <span
                    key={`${group.key}:crowd`}
                    className="absolute bottom-3 -translate-x-1/2 opacity-100 [transition:left_1s_linear,opacity_var(--bounce-dur)_var(--bounce-ease)] starting:opacity-0 motion-reduce:transition-none"
                    style={{ left: `${left.toString()}px` }}
                  >
                    <AvatarGroup label={label} className="[--ring:var(--color-raised)]">
                      {shown.map((person) => (
                        <Tooltip key={person.id} label={person.label}>
                          <span
                            role="img"
                            aria-label={person.label}
                            className="block rounded-full [corner-shape:round]"
                          >
                            <span aria-hidden="true" className="block">
                              <Avatar
                                name={person.name}
                                src={person.picture ?? null}
                                colour={person.colour}
                                tooltip={false}
                              />
                            </span>
                          </span>
                        </Tooltip>
                      ))}
                      {rest.length === 0 ? null : (
                        <AvatarCount
                          count={rest.length}
                          label={alsoHereLabel(rest.map((person) => person.name))}
                        />
                      )}
                    </AvatarGroup>
                  </span>
                );
              })}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted tabular-nums">
        <span>{elapsed}</span>
        {status}
        <span>{total}</span>
      </div>
    </div>
  );
};

AvatarTimeline.displayName = 'AvatarTimeline';

export { AvatarTimeline };
