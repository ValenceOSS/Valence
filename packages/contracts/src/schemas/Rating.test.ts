import { describe, expect, it } from "vitest";
import { SetRatingSchema, averageStars, starFraction } from "@ValenceContracts/schemas/Rating";

describe("RatingSchema", () => {
  it("refuses a rating outside the scale", () => {
    expect(() => SetRatingSchema.parse({ stars: 0 })).toThrow();
    expect(() => SetRatingSchema.parse({ stars: 6 })).toThrow();
  });

  it("refuses half a star, since the scale is whole steps", () => {
    expect(() => SetRatingSchema.parse({ stars: 3.5 })).toThrow();
  });
});

describe("averageStars", () => {
  it("answers with nothing where nobody has rated it", () => {
    expect(averageStars([])).toEqual({ average: null, count: 0 });
  });

  it("rounds to one decimal place", () => {
    expect(averageStars([5, 4, 4])).toEqual({ average: 4.3, count: 3 });
  });
});

describe("starFraction", () => {
  it("fills part way for a figure between", () => {
    expect(starFraction(4.2)).toBeCloseTo(0.84);
  });

  it("brings anything beyond the scale back within it", () => {
    expect(starFraction(9)).toBe(1);
    expect(starFraction(-2)).toBe(0);
  });
});
