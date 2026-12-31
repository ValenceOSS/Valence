import { describe, expect, it } from "vitest";
import { unitOfWait } from "@ValenceScreens/admin/unitOfWait";

describe("unitOfWait", () => {
  it("says a wait in the largest unit it is a whole number of", () => {
    expect(unitOfWait(2880)).toBe("days");
    expect(unitOfWait(2160)).toBe("hours");
    expect(unitOfWait(90)).toBe("minutes");
  });
});
