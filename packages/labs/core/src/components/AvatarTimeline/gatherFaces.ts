import { FACE_SIZES } from "@ValenceLabs/core/components/AvatarTimeline/FACE_SIZES";
import type {
  FaceOnTimeline,
  TimelineGroup,
} from "@ValenceLabs/core/components/AvatarTimeline/AvatarTimeline.types";

type Gathering = { id: string; x: number; atSeconds: number; index: number }[];

/**
 * How wide a group of faces is drawn, at most four across, the last standing for the rest.
 *
 * @param size - How many people are in it.
 * @returns Its width, in pixels.
 */
const widthOf = (size: number): number =>
  FACE_SIZES.face + (Math.min(size, FACE_SIZES.mostShown) - 1) * FACE_SIZES.step;

/**
 * Gathers the people on a timeline into the groups drawn on it: people at about the same point
 * gather, and so do groups that would otherwise be drawn over each other. Each group sits at the
 * middle of where its people are, kept wholly on the bar near either end.
 *
 * Within a group, people keep the order they were given in, which for a party is the order they
 * joined, never where they are, so faces don't swap as their reports change. A group is known by
 * whoever in it came first, so it keeps its key as its people's positions change.
 *
 * @param people - Who, and where each of them has reached.
 * @param durationSeconds - How long the title is.
 * @param width - How wide the bar is, in pixels.
 * @returns The groups, from the start of the bar to its end.
 */
const gatherFaces = (
  people: readonly FaceOnTimeline[],
  durationSeconds: number,
  width: number,
): TimelineGroup[] => {
  const along = (seconds: number) =>
    Math.min(Math.max(seconds / Math.max(durationSeconds, 1), 0), 1) * width;
  const middleOf = (group: Gathering) =>
    group.reduce((sum, face) => sum + face.x, 0) / Math.max(group.length, 1);
  const sorted = people
    .map((person, index) => ({
      id: person.id,
      x: along(person.atSeconds),
      atSeconds: person.atSeconds,
      index,
    }))
    .sort((one, other) => one.atSeconds - other.atSeconds);
  let gathered: Gathering[] = [];

  for (const face of sorted) {
    const group = gathered.at(-1);
    const last = group?.at(-1);

    if (group !== undefined && last !== undefined && face.x - last.x < FACE_SIZES.together) {
      group.push(face);
    } else {
      gathered.push([face]);
    }
  }

  let isMerging = true;

  while (isMerging) {
    isMerging = false;
    const merged: Gathering[] = [];

    for (const group of gathered) {
      const before = merged.at(-1);

      if (
        before !== undefined &&
        middleOf(before) + widthOf(before.length) / 2 + FACE_SIZES.apart >
          middleOf(group) - widthOf(group.length) / 2
      ) {
        before.push(...group);
        isMerging = true;
      } else {
        merged.push(group);
      }
    }

    gathered = merged;
  }

  return gathered.map((found) => {
    const half = widthOf(found.length) / 2;
    const middle = middleOf(found);
    const joined = [...found].sort((one, other) => one.index - other.index);

    return {
      key: joined[0]?.id ?? "",
      x: width < half * 2 ? width / 2 : Math.min(Math.max(middle, half), width - half),
      ids: joined.map((face) => face.id),
    };
  });
};

export { gatherFaces };
