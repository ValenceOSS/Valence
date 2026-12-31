import { describe, expect, it } from "vitest";
import { countOfWait } from "@ValenceScreens/admin/countOfWait";

describe("countOfWait", () => {
  it("says each unit as the number before it needs", () => {
    expect([countOfWait("minutes", 1), countOfWait("minutes", 45)]).toEqual(["minute", "minutes"]);
    expect([countOfWait("hours", 1), countOfWait("hours", 0)]).toEqual(["hour", "hours"]);
    expect([countOfWait("days", 1), countOfWait("days", 2)]).toEqual(["day", "days"]);
  });
});
