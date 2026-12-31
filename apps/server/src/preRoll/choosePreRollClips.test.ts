import { describe, expect, it } from "vitest";
import { PreRollRuleSchema } from "@ValenceContracts/schemas/PreRollRule";
import { PreRollSettingsSchema } from "@ValenceContracts/schemas/PreRollSettings";
import { choosePreRollClips } from "@ValenceServer/preRoll/choosePreRollClips";
import type { PreRollMoment } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollTitle, PreRollWatcher } from "@ValenceServer/preRoll/choosePreRollClips";

const CLIPS = [{ id: "one" }, { id: "two" }];

const FILM: PreRollTitle = {
  mediaId: "film",
  isEpisode: false,
  libraryId: "films",
  seriesId: null,
  genres: ["Drama"],
  collectionIds: ["saga"],
};

const ADULT: PreRollWatcher = { accountId: "ada", profileId: "ada-main", isKids: false };

const choose = ({
  rules = {},
  most = 10,
  moment = "start",
  title = FILM,
  watcher = ADULT,
  month = 12,
}: {
  rules?: Record<string, object>;
  most?: number;
  moment?: PreRollMoment;
  title?: PreRollTitle;
  watcher?: PreRollWatcher;
  month?: number;
} = {}) =>
  choosePreRollClips({
    clips: CLIPS,
    settings: PreRollSettingsSchema.parse({
      isOn: true,
      order: "inOrder",
      most,
      rules: Object.fromEntries(
        Object.entries(rules).map(([id, rule]) => [
          id,
          PreRollRuleSchema.parse({ points: ["beforeFilms"], ...rule }),
        ]),
      ),
    }),
    moment,
    title,
    watcher,
    month,
    random: () => 0,
  });

const idsOf = (chosen: { id: string }[]) => chosen.map(({ id }) => id);

describe("choosePreRollClips", () => {
  it("plays a clip without a rule before films, and not before episodes", () => {
    expect(idsOf(choose())).toEqual(["one", "two"]);
    expect(choose({ title: { ...FILM, isEpisode: true } })).toEqual([]);
  });

  it("plays in the order the clips are given and no more than the server allows", () => {
    const rules = { one: { position: 2 }, two: { position: 1 } };

    expect(idsOf(choose({ rules }))).toEqual(["two", "one"]);
    expect(idsOf(choose({ rules, most: 1 }))).toEqual(["two"]);
  });

  it("plays at the points chosen and nowhere else", () => {
    const rules = {
      one: { points: ["betweenEpisodes"] },
      two: { points: ["afterCredits"] },
    };
    const title = { ...FILM, isEpisode: true };

    expect(idsOf(choose({ rules, title, moment: "start" }))).toEqual([]);
    expect(idsOf(choose({ rules, title, moment: "between" }))).toEqual(["one"]);
    expect(idsOf(choose({ rules, title, moment: "after" }))).toEqual(["two"]);
  });

  it.each([
    ["library", { libraryIds: ["films"] }, { libraryIds: ["other"] }],
    ["genre", { genres: ["Drama"] }, { genres: ["Horror"] }],
    ["collection", { collectionIds: ["saga"] }, { collectionIds: ["other"] }],
    ["title", { mediaItemIds: ["film"] }, { seriesIds: ["show"] }],
  ])("plays before titles chosen by %s only", (_, one, two) => {
    expect(idsOf(choose({ rules: { one, two } }))).toEqual(["one"]);
  });

  it("plays in the months chosen", () => {
    const rules = { one: { months: [12] }, two: { months: [10] } };

    expect(idsOf(choose({ rules }))).toEqual(["one"]);
  });

  it("plays for the accounts and profiles chosen only", () => {
    const rules = { one: { profileIds: ["ada-main"] }, two: { accountIds: ["grace"] } };

    expect(idsOf(choose({ rules }))).toEqual(["one"]);
  });

  it("keeps a clip off children's profiles, or only on them", () => {
    const rules = { one: { kids: "never" }, two: { kids: "only" } };

    expect(idsOf(choose({ rules }))).toEqual(["one"]);
    expect(idsOf(choose({ rules, watcher: { ...ADULT, isKids: true } }))).toEqual(["two"]);
  });

  it("makes a clip unskippable for those named and nobody else", () => {
    const rules = { one: { unskippableAccountIds: ["ada"] } };

    expect(choose({ rules })).toEqual([
      { id: "one", isSkippable: false },
      { id: "two", isSkippable: true },
    ]);
  });
});
