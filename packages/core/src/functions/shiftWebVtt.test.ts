import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shiftWebVtt } from "@ValenceCore/functions/shiftWebVtt";

const FILE = [
  "WEBVTT",
  "",
  "1",
  "00:00:10.000 --> 00:00:12.000",
  "Early line",
  "",
  "2",
  "00:40:05.500 --> 00:40:08.000",
  "Later line",
  "",
].join("\n");

describe("shiftWebVtt", () => {
  it("leaves a file alone when there is nothing to shift", async () => {
    expect(await shiftWebVtt(FILE, 0)).toBe(FILE);
  });

  it("moves cues back by the amount the stream starts in", async () => {
    const shifted = await shiftWebVtt(FILE, 2400);

    expect(shifted).toContain("00:00:05.500 --> 00:00:08.000");
  });

  it("keeps the header", async () => {
    expect((await shiftWebVtt(FILE, 2400)).startsWith("WEBVTT")).toBe(true);
  });

  it("does not leave the blank line a dropped cue was preceded by", async () => {
    expect(await shiftWebVtt(FILE, 2400)).not.toContain("\n\n\n");
  });

  it("keeps whatever settings followed the timing", async () => {
    const withSettings =
      "00:00:20.000 --> 00:00:22.000 line:62% position:10%,line-left align:start\nA line";

    expect(await shiftWebVtt(withSettings, 10)).toContain(
      "00:00:10.000 --> 00:00:12.000 line:62% position:10%,line-left align:start",
    );
  });

  it("reads a timing written without hours", async () => {
    expect(await shiftWebVtt("00:30.000 --> 00:35.000\nA line", 10)).toContain(
      "00:00:20.000 --> 00:00:25.000",
    );
  });

  it("drops the text belonging to a dropped cue, not only its timing", async () => {
    const two = [
      "00:00:01.000 --> 00:00:02.000",
      "Gone",
      "",
      "00:01:00.000 --> 00:01:02.000",
      "Kept",
    ].join("\n");

    expect(await shiftWebVtt(two, 30)).toBe("WEBVTT\n\n1\n00:00:30.000 --> 00:00:32.000\nKept\n");
  });

  it("shifts a cue forwards when the stream starts before the file does", async () => {
    expect(await shiftWebVtt("00:00:10.000 --> 00:00:12.000\nA line", -5)).toContain(
      "00:00:15.000 --> 00:00:17.000",
    );
  });

  it("clips a cue still on screen when the stream begins to the start", async () => {
    expect(await shiftWebVtt("WEBVTT\n\n00:00:08.000 --> 00:00:12.000\nHalf said", 10)).toContain(
      "00:00:00.000 --> 00:00:02.000\nHalf said",
    );
  });

  it("reads a file whose cues carry names, notes and styles of their own", async () => {
    const dressed = [
      "WEBVTT",
      "",
      "STYLE",
      "::cue { color: yellow }",
      "",
      "NOTE written by hand",
      "",
      "opening",
      "00:01:00.000 --> 00:01:02.000",
      "Named cue",
    ].join("\n");

    expect(await shiftWebVtt(dressed, 30)).toBe(
      "WEBVTT\n\n1\n00:00:30.000 --> 00:00:32.000\nNamed cue\n",
    );
  });
});

describe("shifting a real-world awkward file", () => {
  it("keeps every cue's placement through a header, styles, notes, regions and names", async () => {
    const awkward = readFileSync(new URL("./fixtures/awkward.vtt", import.meta.url), "utf8");

    expect(await shiftWebVtt(awkward, 60)).toBe(
      [
        "WEBVTT",
        "",
        "1",
        "00:00:00.000 --> 00:00:02.000 line:10% align:start",
        "Named, without hours",
        "",
        "2",
        "00:00:30.000 --> 00:00:33.000 position:90%,line-right size:30%",
        "<v Anna>Positioned</v>",
        "",
        "3",
        "00:00:31.000 --> 00:00:32.000",
        "Overlapping",
        "",
      ].join("\n"),
    );
  });
});
