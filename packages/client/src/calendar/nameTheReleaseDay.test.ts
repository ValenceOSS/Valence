import { describe, expect, it } from "vitest";
import { nameTheReleaseDay } from "@ValenceClient/calendar/nameTheReleaseDay";

describe("nameTheReleaseDay", () => {
  it("says the whole day, the month, or the year, as far as it is known", () => {
    expect(nameTheReleaseDay("2025-08-29", "en-GB")).toBe("29 August 2025");
    expect(nameTheReleaseDay("2025-08", "en-GB")).toBe("August 2025");
    expect(nameTheReleaseDay("2025", "en-GB")).toBe("2025");
  });
});
