import { describe, expect, it } from "vitest";
import { monthsOf } from "@ValenceLabs/core/components/PhotoGrid/monthsOf";

const group = (id: string, month: string, count: number) => ({
  id,
  title: id,
  month,
  year: "2025",
  photos: Array.from({ length: count }, (_, n) => ({
    id: `${id}${n}`,
    src: "/a.webp",
    width: 1,
    height: 1,
    alt: "a",
  })),
});

describe("monthsOf", () => {
  it("gathers the days of each month and counts their photos", () => {
    expect(monthsOf([group("a", "June", 3), group("b", "June", 2), group("c", "May", 1)])).toEqual([
      { id: "June 2025", title: "June 2025", detail: "5 photos" },
      { id: "May 2025", title: "May 2025", detail: "1 photo" },
    ]);
  });
});
