import { MARK_TAG } from '@ValenceMobile/carrying/MARK_TAG';

const MARK = { glides: true, lifts: false, waitsFor: 3000, fadesOver: 250 } as const;

const FACE = { glides: false, lifts: true, waitsFor: 4000, fadesOver: 180 } as const;

/**
 * How a thing is carried between screens, by what it is: Valence's mark glides, waits up to three
 * seconds for a screen to take it and fades quickly when none does; a face springs a little more
 * briskly, lifts a little while nothing has taken it yet, and waits a while longer, as somebody
 * signing in waits for the screen behind.
 *
 * @param tag - What is carried.
 * @returns How it moves.
 */
const howItIsCarried = (
  tag: string,
): { glides: boolean; lifts: boolean; waitsFor: number; fadesOver: number } =>
  tag === MARK_TAG ? MARK : FACE;

export { howItIsCarried };
