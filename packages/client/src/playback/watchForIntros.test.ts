import { describe, expect, it } from "vitest";
import { A_MOMENT_SECONDS, watchForIntros } from "@ValenceClient/playback/watchForIntros";
import type { IntroWatch } from "@ValenceClient/playback/watchForIntros";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";

const INTRO: MediaSegment = {
  kind: "intro",
  startSeconds: 60,
  endSeconds: 150,
  source: "fingerprint",
};

const AT_THE_START: MediaSegment = { ...INTRO, startSeconds: 0, endSeconds: 45 };

/**
 * Plays a viewing through the moments given, one after another, as a player reports them.
 *
 * @param moments - Where the player was at each report.
 * @param segments - The item's marked stretches.
 * @param opensAt - Where the player was asked to begin.
 * @returns Each intro skipped, in the order skipped, and what was seen by the end.
 */
const play = (
  moments: readonly number[],
  segments: readonly MediaSegment[] = [INTRO],
  opensAt = moments[0] ?? 0,
): { skipped: { at: number; intro: MediaSegment }[]; watch: IntroWatch | null } =>
  moments.reduce<{ skipped: { at: number; intro: MediaSegment }[]; watch: IntroWatch | null }>(
    (so, seconds) => {
      const counted = watchForIntros({ watch: so.watch, opensAt, segments, seconds });

      return {
        skipped:
          counted.skip === null
            ? so.skipped
            : [...so.skipped, { at: seconds, intro: counted.skip }],
        watch: counted.watch,
      };
    },
    { skipped: [], watch: null },
  );

describe("watchForIntros", () => {
  it("skips an intro once playback plays into it from before", () => {
    expect(play([55, 56, 57, 58, 59, 60.2]).skipped).toEqual([{ at: 60.2, intro: INTRO }]);
  });

  it("skips it once, however long the player takes to arrive at its end", () => {
    expect(play([58, 59, 60.2, 60.4, 60.6, 61]).skipped).toHaveLength(1);
  });

  it("never skips it again once the viewer moves back into it", () => {
    expect(play([58, 59, 60.2, 150, 151, 70, 71, 72]).skipped).toHaveLength(1);
  });

  it("never skips it again once the viewer moves back to before it and plays on into it", () => {
    expect(play([58, 59, 60.2, 150, 151, 40, 41, 42]).skipped).toHaveLength(1);
    expect(play([58, 59, 60.2, 150, 151, 57, 58, 59, 60, 61]).skipped).toHaveLength(1);
  });

  it("leaves an intro the viewer moved into on purpose", () => {
    expect(play([20, 21, 22, 75, 76, 77]).skipped).toEqual([]);
  });

  it("leaves an intro the viewer moved to the very start of", () => {
    expect(play([20, 21, 60, 61, 62]).skipped).toEqual([]);
  });

  it("leaves an intro playback began well into", () => {
    expect(play([90, 91, 92]).skipped).toEqual([]);
    expect(play([60 + A_MOMENT_SECONDS + 1, 64]).skipped).toEqual([]);
  });

  it("skips an intro playback began within a moment of", () => {
    expect(play([60 + A_MOMENT_SECONDS - 0.5]).skipped).toEqual([
      { at: 60 + A_MOMENT_SECONDS - 0.5, intro: INTRO },
    ]);
  });

  it("skips an intro at the very start of an episode", () => {
    expect(play([0, 0.25], [AT_THE_START]).skipped).toEqual([{ at: 0, intro: AT_THE_START }]);
  });

  it("skips an intro at the start that was only known of a few seconds in", () => {
    const before = play([0, 0.5, 1, 1.5, 2, 2.5], []);
    const counted = watchForIntros({
      watch: before.watch,
      opensAt: 0,
      segments: [AT_THE_START],
      seconds: 3,
    });

    expect(counted.skip).toEqual(AT_THE_START);
  });

  it("takes no moment left over from before the player got to where it was asked to begin", () => {
    expect(play([0, 0.25, 1500, 1500.5], [AT_THE_START], 1500).skipped).toEqual([]);
    expect(play([2580, 0, 0.5], [AT_THE_START], 0).skipped).toEqual([
      { at: 0, intro: AT_THE_START },
    ]);
  });

  it("leaves an intro at the start alone for somebody picking up later in the episode", () => {
    expect(play([1500, 1501, 0, 1], [AT_THE_START], 1500).skipped).toEqual([]);
  });

  it("skips each intro of an item once", () => {
    const second: MediaSegment = { ...INTRO, startSeconds: 900, endSeconds: 960 };

    expect(play([59, 60, 150, 151, 899, 900], [INTRO, second]).skipped).toEqual([
      { at: 60, intro: INTRO },
      { at: 900, intro: second },
    ]);
  });

  it("never skips a recap, the credits or a preview", () => {
    const others: MediaSegment[] = [
      { ...INTRO, kind: "recap" },
      { ...INTRO, kind: "credits" },
      { ...INTRO, kind: "preview" },
    ];

    expect(play([58, 59, 60, 61], others).skipped).toEqual([]);
  });

  it("skips nothing where nothing is marked", () => {
    expect(play([0, 1, 2], []).skipped).toEqual([]);
  });
});
