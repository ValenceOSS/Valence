import { describe, expect, it } from "vitest";
import { bedtimeAt } from "@ValenceServer/screenTime/bedtimeAt";

const NIGHT = { from: 19 * 60 + 30, until: 7 * 60 };
const AFTERNOON = { from: 13 * 60, until: 15 * 60 };

describe("bedtimeAt", () => {
  it("says nothing where there is no bedtime", () => {
    expect(bedtimeAt(null, 20 * 60, 0, 0)).toBeNull();
  });

  it("holds now within the hours of a bedtime running through midnight", () => {
    expect(bedtimeAt(NIGHT, 23 * 60, 0, 0)).toEqual({
      isInWindow: true,
      holdsInSeconds: 0,
      endsInSeconds: 8 * 3600,
    });
    expect(bedtimeAt(NIGHT, 6 * 60 + 59, 30, 0)).toMatchObject({
      isInWindow: true,
      holdsInSeconds: 0,
      endsInSeconds: 30,
    });
  });

  it("holds once its hours begin, outside them", () => {
    expect(bedtimeAt(NIGHT, 19 * 60, 0, 0)).toEqual({
      isInWindow: false,
      holdsInSeconds: 1800,
      endsInSeconds: 12 * 3600,
    });
    expect(bedtimeAt(AFTERNOON, 15 * 60, 0, 0)).toMatchObject({
      isInWindow: false,
      holdsInSeconds: 22 * 3600,
    });
  });

  it("holds once time given runs out, inside its hours or across their start", () => {
    expect(bedtimeAt(NIGHT, 20 * 60, 0, 900)).toMatchObject({
      isInWindow: true,
      holdsInSeconds: 900,
    });
    expect(bedtimeAt(NIGHT, 19 * 60, 0, 3600)).toMatchObject({
      isInWindow: false,
      holdsInSeconds: 3600,
    });
  });

  it("never holds where time given lasts past the end of its hours", () => {
    expect(bedtimeAt(NIGHT, 6 * 60 + 55, 0, 900)).toMatchObject({
      isInWindow: true,
      holdsInSeconds: null,
    });
  });
});
