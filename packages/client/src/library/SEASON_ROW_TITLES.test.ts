import { describe, expect, it } from "vitest";
import { SEASONS } from "@ValenceContracts/constants/SEASONS";
import { t } from "@ValenceI18n/t";
import { SEASON_ROW_TITLES } from "./SEASON_ROW_TITLES";

describe("SEASON_ROW_TITLES", () => {
  it("names a row for every season, each differently", () => {
    const titles = SEASONS.map((season) => t(SEASON_ROW_TITLES[season]));

    expect(titles).toStrictEqual(["Halloween films", "Christmas films"]);
  });
});
