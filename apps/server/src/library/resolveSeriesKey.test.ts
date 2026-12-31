import { describe, expect, it } from "vitest";
import { resolveSeriesKey } from "@ValenceServer/library/resolveSeriesKey";

describe("resolveSeriesKey", () => {
  it("gives a film no programme, since a film is not a series of one", () => {
    expect(
      resolveSeriesKey({ externalId: "329", seriesFolder: "/media", seriesTitle: null }),
    ).toBeNull();
  });

  it("takes the folder, which every episode of a programme shares before anybody is asked", () => {
    const key = resolveSeriesKey({
      externalId: "2316",
      seriesFolder: "/media/The Office",
      seriesTitle: "The Office",
    });

    expect(key).toBe("folder:/media/The Office");
  });

  it("holds a programme together when the catalogue answered for only some of it", () => {
    const answered = resolveSeriesKey({
      externalId: "4546",
      seriesFolder: "/media/Curb Your Enthusiasm",
      seriesTitle: "Curb Your Enthusiasm",
    });

    const timedOut = resolveSeriesKey({
      externalId: null,
      seriesFolder: "/media/Curb Your Enthusiasm",
      seriesTitle: "Curb Your Enthusiasm",
    });

    expect(timedOut).toBe(answered);
  });

  it("keeps two programmes of one name apart, each in its own folder", () => {
    const uk = resolveSeriesKey({
      externalId: "2996",
      seriesFolder: "/media/The Office (UK)",
      seriesTitle: "The Office",
    });

    const us = resolveSeriesKey({
      externalId: "2316",
      seriesFolder: "/media/The Office (US)",
      seriesTitle: "The Office",
    });

    expect(uk).not.toBe(us);
  });

  it("holds it together across a retitle by the folder too, when nothing named it", () => {
    const before = resolveSeriesKey({
      externalId: null,
      seriesFolder: "/media/Some Show",
      seriesTitle: "Some Show",
    });

    const after = resolveSeriesKey({
      externalId: null,
      seriesFolder: "/media/Some Show",
      seriesTitle: "Some Show (2024)",
    });

    expect(after).toBe(before);
  });

  it("reads a programme that was moved as a new one, which is the cost of trusting the folder", () => {
    const filed = resolveSeriesKey({
      externalId: "2316",
      seriesFolder: "/media/TV/The Office",
      seriesTitle: "The Office",
    });

    const refiled = resolveSeriesKey({
      externalId: "2316",
      seriesFolder: "/media/Comedy/The Office",
      seriesTitle: "The Office",
    });

    expect(refiled).not.toBe(filed);
  });

  it("falls back to the catalogue for a loose file the root itself holds", () => {
    expect(
      resolveSeriesKey({ externalId: "2316", seriesFolder: null, seriesTitle: "The Office" }),
    ).toBe("catalogue:2316");
  });

  it("falls back to the title for a loose file with nothing else to go on", () => {
    expect(
      resolveSeriesKey({ externalId: null, seriesFolder: null, seriesTitle: "Some Show" }),
    ).toBe("title:some show");
  });

  it("reads that last resort the same however a release capitalised it", () => {
    expect(
      resolveSeriesKey({ externalId: null, seriesFolder: null, seriesTitle: "SOME SHOW" }),
    ).toBe(resolveSeriesKey({ externalId: null, seriesFolder: null, seriesTitle: "Some Show" }));
  });

  it("treats an empty title as no programme at all", () => {
    expect(
      resolveSeriesKey({ externalId: "1", seriesFolder: "/media", seriesTitle: "" }),
    ).toBeNull();
  });

  it("ignores an empty catalogue id rather than keying every programme on it", () => {
    expect(resolveSeriesKey({ externalId: "", seriesFolder: null, seriesTitle: "Show" })).toBe(
      "title:show",
    );
  });
});
