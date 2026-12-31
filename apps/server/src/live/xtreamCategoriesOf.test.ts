import { describe, expect, it } from "vitest";
import { xtreamCategoriesOf } from "@ValenceServer/live/xtreamCategoriesOf";

const stream = (id: string, categoryId: string | null, isAdult = false) => ({
  id,
  number: null,
  name: id,
  logoUrl: null,
  guideId: null,
  categoryId,
  isAdult,
  archiveDays: null,
});

describe("xtreamCategoriesOf", () => {
  it("counts the channels in each category and says which hold any for adults, in the provider’s order", () => {
    expect(
      xtreamCategoriesOf({
        categories: [
          { id: "2", name: "Sport" },
          { id: "1", name: "News" },
          { id: "9", name: "Empty" },
        ],
        streams: [stream("a", "1"), stream("b", "2"), stream("c", "2", true), stream("d", null)],
      }),
    ).toStrictEqual([
      { id: "2", name: "Sport", channelCount: 2, isAdult: true },
      { id: "1", name: "News", channelCount: 1, isAdult: false },
      { id: "9", name: "Empty", channelCount: 0, isAdult: false },
    ]);
  });
});
