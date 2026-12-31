import { describe, expect, it } from "vitest";
import { appleShelvesIn } from "@ValenceServer/music/web/apple/appleShelvesIn";

const pageOf = (data: string) =>
  `<html><script type="application/json" id="serialized-server-data">${data}</script></html>`;

describe("appleShelvesIn", () => {
  it("reads each shelf with its kind, heading and items", () => {
    const page = pageOf(
      JSON.stringify({
        data: [
          {
            data: {
              sections: [
                {
                  id: "square-lockup-swoosh - 1",
                  itemKind: "squareLockup",
                  header: { item: { titleLink: { title: "Christmas is Coming" } } },
                  items: [{ id: "one" }],
                },
                { id: "hero", itemKind: "flowcaseLockup", items: [] },
              ],
            },
          },
        ],
      }),
    );

    expect(appleShelvesIn(page)).toEqual([
      {
        id: "square-lockup-swoosh - 1",
        kind: "squareLockup",
        title: "Christmas is Coming",
        items: [{ id: "one" }],
      },
      { id: "hero", kind: "flowcaseLockup", title: null, items: [] },
    ]);
  });

  it("reads nothing from a page without the data", () => {
    expect(appleShelvesIn("<html></html>")).toEqual([]);
  });

  it("reads nothing from data it cannot parse", () => {
    expect(appleShelvesIn(pageOf("{not json"))).toEqual([]);
  });
});
