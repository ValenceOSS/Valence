import { describe, expect, it } from "vitest";
import { nameOfWait } from "@ValenceScreens/admin/nameOfWait";

const CHOICES = [
  { id: "1440", label: "A day" },
  { id: "10080", label: "A week" },
];

describe("nameOfWait", () => {
  it("names a wait that is one of the choices as the choice is named", () => {
    expect(nameOfWait(1440, CHOICES)).toBe("A day");
  });

  it("says never for a rule that never gives up", () => {
    expect(nameOfWait(null, CHOICES)).toBe("Never");
  });

  it("counts any other wait in the largest unit it is a whole number of", () => {
    expect(nameOfWait(90, CHOICES)).toBe("90 minutes");
    expect(nameOfWait(2160, CHOICES)).toBe("36 hours");
    expect(nameOfWait(60, CHOICES)).toBe("1 hour");
    expect(nameOfWait(2880, CHOICES)).toBe("2 days");
  });
});
