import { describe, expect, it } from "vitest";
import { rankRecommendations } from "@ValenceServer/music/mixes/rankRecommendations";

const SEEDS = [
  {
    name: "Sleep Token",
    weight: 2,
    similar: [
      { name: "Bad Omens", match: 0.9 },
      { name: "Spiritbox", match: 0.8 },
      { name: "Loathe", match: 0.7 },
    ],
  },
  {
    name: "Deftones",
    weight: 1,
    similar: [
      { name: "Loathe", match: 0.8 },
      { name: "Chino Moreno", match: 0.4 },
    ],
  },
];

describe("rankRecommendations", () => {
  it("puts an artist similar to several seeds above one similar to only one", () => {
    const ranked = rankRecommendations(SEEDS);

    expect(ranked[0]?.name).toBe("Loathe");
    expect(ranked[0]?.seeds).toEqual(["Sleep Token", "Deftones"]);
  });

  it("says which seed each artist is most like", () => {
    const ranked = rankRecommendations(SEEDS);

    expect(ranked.find((one) => one.name === "Bad Omens")?.because).toBe("Sleep Token");
  });

  it("leaves out the artists it is told to", () => {
    const ranked = rankRecommendations(SEEDS, { isLeftOut: (name) => name === "Loathe" });

    expect(ranked.map((one) => one.name)).not.toContain("Loathe");
  });

  it("lifts artists whose genres match the listener’s taste", () => {
    const tags = new Map([
      ["Chino Moreno", ["shoegaze"]],
      ["Spiritbox", ["metalcore"]],
    ]);
    const ranked = rankRecommendations(SEEDS, {
      tagsOf: (name) => tags.get(name) ?? [],
      tasteTags: new Map([["shoegaze", 5]]),
    });
    const plain = rankRecommendations(SEEDS);

    expect(ranked.find((one) => one.name === "Chino Moreno")?.score).toBeGreaterThan(
      plain.find((one) => one.name === "Chino Moreno")?.score ?? 0,
    );
  });

  it("favours lesser-known finds more the deeper it is asked to go", () => {
    const safer = rankRecommendations(SEEDS, { mode: "safer" });
    const deeper = rankRecommendations(SEEDS, { mode: "deeper" });
    const gap = (ranked: typeof safer) =>
      (ranked.find((one) => one.name === "Bad Omens")?.score ?? 0) -
      (ranked.find((one) => one.name === "Chino Moreno")?.score ?? 0);

    expect(gap(deeper)).toBeLessThan(gap(safer));
  });

  it("gives back no more than it is asked for", () => {
    expect(rankRecommendations(SEEDS, { limit: 2 })).toHaveLength(2);
  });

  it("spreads its picks across the seeds rather than following one", () => {
    const seeds = [
      {
        name: "A",
        weight: 1,
        similar: [
          { name: "A1", match: 0.9 },
          { name: "A2", match: 0.89 },
          { name: "A3", match: 0.88 },
        ],
      },
      { name: "B", weight: 1, similar: [{ name: "B1", match: 0.86 }] },
    ];

    expect(rankRecommendations(seeds, { limit: 2 }).map((one) => one.name)).toEqual(["A1", "B1"]);
  });
});
