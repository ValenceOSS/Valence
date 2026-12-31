import { describe, expect, it } from "vitest";
import { tParts } from "@ValenceI18n/tParts";

describe("tParts", () => {
  it("puts each filling where its gap falls, between the words", () => {
    const link = { kind: "link" };

    expect(tParts("requests.downloads.clientSaid", { name: link, said: "nothing" })).toEqual([
      link,
      " said: ",
      "nothing",
    ]);
  });

  it("leaves a gap with no filling as written", () => {
    expect(tParts("requests.downloads.clientSaid", {})).toEqual(["{name}", " said: ", "{said}"]);
  });

  it("uses the form for the count, with the filling where the number goes", () => {
    const number = { kind: "number" };

    expect(tParts("common.count.songs", { count: number }, 1)).toEqual([number, " song"]);
    expect(tParts("common.count.songs", { count: "3" }, 3)).toEqual(["3", " songs"]);
  });
});
