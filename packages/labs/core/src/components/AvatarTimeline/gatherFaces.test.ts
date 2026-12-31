import { describe, expect, it } from "vitest";
import { gatherFaces } from "@ValenceLabs/core/components/AvatarTimeline/gatherFaces";

describe("gatherFaces", () => {
  it("gives somebody alone a group of their own at the point they reached", () => {
    expect(gatherFaces([{ id: "dan", atSeconds: 50 }], 100, 400)).toEqual([
      { key: "dan", x: 200, ids: ["dan"] },
    ]);
  });

  it("gathers people at about the same point, known by whoever came first", () => {
    const groups = gatherFaces(
      [
        { id: "sam", atSeconds: 51 },
        { id: "dan", atSeconds: 50 },
        { id: "kit", atSeconds: 90 },
      ],
      100,
      400,
    );

    expect(groups.map((group) => group.key)).toEqual(["sam", "kit"]);
    expect(groups[0]?.ids).toEqual(["sam", "dan"]);
  });

  it("orders a group by who joined first, never by where they are", () => {
    const [group] = gatherFaces(
      [
        { id: "kit", atSeconds: 55 },
        { id: "sam", atSeconds: 50.6 },
        { id: "dan", atSeconds: 50 },
      ],
      100,
      400,
    );

    expect(group?.ids).toEqual(["kit", "sam", "dan"]);
  });

  it("gathers groups that would be drawn over each other", () => {
    const groups = gatherFaces(
      [
        { id: "a", atSeconds: 40 },
        { id: "b", atSeconds: 40 },
        { id: "c", atSeconds: 40 },
        { id: "d", atSeconds: 49 },
      ],
      100,
      400,
    );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.ids).toEqual(["a", "b", "c", "d"]);
  });

  it("keeps a group wholly on the bar near either end", () => {
    const groups = gatherFaces(
      [
        { id: "a", atSeconds: 0 },
        { id: "b", atSeconds: 0 },
        { id: "z", atSeconds: 100 },
      ],
      100,
      400,
    );

    expect(groups[0]?.x).toBe(28);
    expect(groups[1]?.x).toBe(384);
  });

  it("centres a group on a bar too narrow to hold it", () => {
    expect(
      gatherFaces(
        [
          { id: "a", atSeconds: 10 },
          { id: "b", atSeconds: 10 },
        ],
        100,
        40,
      )[0]?.x,
    ).toBe(20);
  });

  it("keeps people before the start or past the end on the bar, even with no length known", () => {
    const groups = gatherFaces(
      [
        { id: "a", atSeconds: -5 },
        { id: "z", atSeconds: 500 },
      ],
      0,
      400,
    );

    expect(groups.map((group) => group.x)).toEqual([16, 384]);
  });
});
