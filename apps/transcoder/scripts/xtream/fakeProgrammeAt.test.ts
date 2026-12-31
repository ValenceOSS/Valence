import { describe, expect, it } from "vitest";
import { fakeProgrammeAt } from "@ValenceTranscoder/xtream/fakeProgrammeAt";

describe("fakeProgrammeAt", () => {
  it("takes a programme from the schedule for the channel’s kind, turning over each hour", () => {
    const first = fakeProgrammeAt("UK News 1", 0);
    const next = fakeProgrammeAt("UK News 1", 1);

    expect(first.title).toBe("The Briefing");
    expect(next.title).not.toBe(first.title);
    expect(fakeProgrammeAt("US Kids 3", 0).title).toBe("Paint Pals");
  });

  it("gives the same programme for the same channel and hour, wherever it is asked", () => {
    expect(fakeProgrammeAt("DE Sport 2", 491_234)).toEqual(fakeProgrammeAt("DE Sport 2", 491_234));
  });

  it("gives a channel of no kind it knows a programme still", () => {
    expect(fakeProgrammeAt("Somewhere 1", 5).title).toBe("Feature Presentation");
  });
});
