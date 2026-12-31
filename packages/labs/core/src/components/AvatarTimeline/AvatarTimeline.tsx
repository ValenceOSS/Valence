import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { AvatarCount } from "@ValenceLabs/core/components/AvatarCount/AvatarCount";
import { AvatarGroup } from "@ValenceLabs/core/components/AvatarGroup/AvatarGroup";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { cn } from "@ValenceLabs/core/functions/cn";
import { useElementWidth } from "@ValenceLabs/core/functions/useElementWidth";
import { FACE_SIZES } from "@ValenceLabs/core/components/AvatarTimeline/FACE_SIZES";
import { gatherFaces } from "@ValenceLabs/core/components/AvatarTimeline/gatherFaces";
import type {
  AvatarTimelineProps,
  TimelinePerson,
} from "@ValenceLabs/core/components/AvatarTimeline/AvatarTimeline.types";

const UNMEASURED_WIDTH_PX = 480;

/**
 * Lists names the English way, as the default for what a group or count is read out as.
 *
 * @param names - Who to list.
 * @returns The list.
 */
const listed = (names: readonly string[]): string =>
  new Intl.ListFormat("en", { type: "conjunction" }).format(names);

/**
 * Names everybody a count stands for, in English.
 *
 * @param names - Who the count stands for.
 * @returns The sentence read out for the count.
 */
const alsoHere = (names: readonly string[]): string => `Also here: ${listed(names)}`;

/**
 * A title's timeline with everybody watching it together on it: a Progress bar of how far it has
 * played, and above it an Avatar for each person at the point they have reached, gliding along as
 * their places are reported. People at about the same point gather into an AvatarGroup, which
 * spreads under the pointer; past four, the last place is an AvatarCount naming the rest.
 *
 * @param label - What the timeline is, read out for it.
 * @param durationSeconds - How long the title is.
 * @param filledSeconds - How far the bar is filled.
 * @param people - Who is watching, where each has reached, and the picture and colour of their avatar.
 * @param elapsed - The time so far, as written beneath the start.
 * @param total - The title's length, as written beneath the end.
 * @param status - Anything said between the two times.
 * @param alsoHereLabel - What a count is read out as, given who it stands for.
 * @param groupLabel - What a group is read out as, given who is in it.
 * @param className - Extra classes for the caller's own layout.
 */
const AvatarTimeline = ({
  label,
  durationSeconds,
  filledSeconds,
  people,
  elapsed,
  total,
  status,
  alsoHereLabel = alsoHere,
  groupLabel = listed,
  className,
}: AvatarTimelineProps) => {
  const { ref: bar, width } = useElementWidth<HTMLDivElement>();
  const across = width !== null && width > 0 ? width : UNMEASURED_WIDTH_PX;
  const groups = gatherFaces(people, durationSeconds, across);
  const face = (person: TimelinePerson) => (
    <Avatar
      key={person.id}
      name={person.name}
      label={person.label}
      src={person.picture ?? null}
      colour={person.colour}
    />
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("v-avatar-timeline flex flex-col gap-2 pt-12", className)}
    >
      <div ref={bar} className="relative w-full">
        <Progress
          label={label}
          value={Math.min(Math.max(filledSeconds, 0), durationSeconds)}
          max={durationSeconds}
          thin
          full
        />
        {groups.map((group) => {
          const members = group.ids.flatMap((id) => people.filter((person) => person.id === id));
          const isCrowd = members.length > FACE_SIZES.mostShown;
          const shown = isCrowd ? members.slice(0, FACE_SIZES.mostShown - 1) : members;
          const rest = isCrowd ? members.slice(FACE_SIZES.mostShown - 1) : [];
          const [only] = members;

          return (
            <span
              key={group.key}
              className="absolute bottom-3 flex -translate-x-1/2 scale-100 opacity-100 [transition:left_1s_linear,opacity_var(--bounce-dur)_var(--bounce-ease),scale_var(--bounce-dur)_var(--bounce-ease)] starting:scale-90 starting:opacity-0 motion-reduce:transition-none"
              style={{ left: `${((group.x / across) * 100).toString()}%` }}
            >
              {members.length === 1 && only !== undefined ? (
                face(only)
              ) : (
                <AvatarGroup
                  label={groupLabel(members.map((person) => person.name))}
                  className="[--ring:var(--color-raised)]"
                >
                  {shown.map(face)}
                  {rest.length === 0 ? null : (
                    <AvatarCount
                      count={rest.length}
                      label={alsoHereLabel(rest.map((person) => person.name))}
                    />
                  )}
                </AvatarGroup>
              )}
            </span>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted tabular-nums">
        <span>{elapsed}</span>
        {status}
        <span>{total}</span>
      </div>
    </div>
  );
};
AvatarTimeline.displayName = "AvatarTimeline";

export { AvatarTimeline };
