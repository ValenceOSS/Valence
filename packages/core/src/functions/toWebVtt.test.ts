import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toWebVtt, fromSubRip, fromAdvancedSubStation } from "@ValenceCore/functions/toWebVtt";

const fixture = (name: string) =>
  readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

const subRip = ["1", "00:00:01,000 --> 00:00:03,500", "Line one", "", "2"].join("\n");

const advancedSubStation = [
  "[Events]",
  "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  "Dialogue: 0,0:00:01.00,0:00:03.50,Default,,0,0,0,,Line one",
].join("\n");

describe("fromSubRip", () => {
  it("declares itself as WebVTT", async () => {
    expect((await fromSubRip(subRip)).startsWith("WEBVTT\n")).toBe(true);
  });

  it("turns the comma in a timestamp into the full stop WebVTT wants", async () => {
    expect(await fromSubRip(subRip)).toContain("00:00:01.000 --> 00:00:03.500");
  });

  it("keeps the text of every cue", async () => {
    expect(await fromSubRip(subRip)).toContain("Line one");
  });

  it("pads an hour written with a single digit", async () => {
    expect(await fromSubRip("1\n0:00:01,000 --> 0:00:02,000\nLine\n")).toContain("00:00:01.000");
  });

  it("survives a file saved with Windows line endings and a byte order mark", async () => {
    const windows = `﻿1\r\n00:00:01,000 --> 00:00:02,000\r\nLine\r\n`;

    expect(await fromSubRip(windows)).toBe("WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.000\nLine\n");
  });

  it("reads a file saved with nothing but carriage returns between its lines", async () => {
    expect(await fromSubRip("1\r00:00:01,000 --> 00:00:02,000\rLine\r")).toContain(
      "00:00:01.000 --> 00:00:02.000\nLine",
    );
  });

  it("reads cues written without a number above them", async () => {
    const unnumbered = "00:00:01,000 --> 00:00:02,000\nOne\n\n00:00:03,000 --> 00:00:04,000\nTwo";

    expect(await fromSubRip(unnumbered)).toContain("00:00:03.000 --> 00:00:04.000\nTwo");
  });

  it("keeps a line after a blank one inside the same cue, since a blank line ends a cue", async () => {
    const spaced =
      "1\n00:00:01,000 --> 00:00:02,000\nFirst\n\nSecond\n\n2\n00:00:03,000 --> 00:00:04,000\nThird";

    expect(await fromSubRip(spaced)).toContain("00:00:01.000 --> 00:00:02.000\nFirst\nSecond\n");
  });

  it("reads the rest of a file the library refuses, for a cue with no timing", async () => {
    const broken = ["1", "No timing here", "", "2", "00:00:04,000 --> 00:00:05,000", "Kept"].join(
      "\n",
    );

    expect(await fromSubRip(broken)).toBe("WEBVTT\n\n1\n00:00:04.000 --> 00:00:05.000\nKept\n");
  });
});

describe("fromAdvancedSubStation", () => {
  it("keeps the dialogue and its timing", () => {
    const converted = fromAdvancedSubStation(advancedSubStation);

    expect(converted).toContain("00:00:01.000 --> 00:00:03.500");
    expect(converted).toContain("Line one");
  });

  it("drops the styling codes, which WebVTT cannot express", () => {
    const styled = advancedSubStation.replace("Line one", "{\\pos(400,570)\\c&HFFFFFF&}Line one");

    expect(fromAdvancedSubStation(styled)).toContain("Line one");
    expect(fromAdvancedSubStation(styled)).not.toContain("\\pos");
  });

  it("reads the format line rather than assuming the column order", () => {
    const reordered = [
      "[Events]",
      "Format: Start, End, Text",
      "Dialogue: 0:00:05.00,0:00:06.00,Later line",
    ].join("\n");

    expect(fromAdvancedSubStation(reordered)).toContain("00:00:05.000 --> 00:00:06.000");
    expect(fromAdvancedSubStation(reordered)).toContain("Later line");
  });

  it("keeps dialogue containing commas whole", () => {
    const commas = advancedSubStation.replace("Line one", "Wait, stop, listen");

    expect(fromAdvancedSubStation(commas)).toContain("Wait, stop, listen");
  });

  it("turns a hard line break into a real one", () => {
    const broken = advancedSubStation.replace("Line one", "First\\NSecond");

    expect(fromAdvancedSubStation(broken)).toContain("First\nSecond");
  });

  it("ignores everything that is not dialogue", () => {
    const withHeader = ["[Script Info]", "Title: Something", advancedSubStation].join("\n");

    expect(fromAdvancedSubStation(withHeader)).not.toContain("Script Info");
  });

  it("produces a valid, empty track when a script has no dialogue", () => {
    expect(fromAdvancedSubStation("[Script Info]\nTitle: Nothing")).toBe("WEBVTT\n\n");
  });

  it("drops a line whose timing cannot be read rather than emitting a broken cue", () => {
    const unreadable = advancedSubStation.replace("0:00:01.00", "whenever");

    expect(fromAdvancedSubStation(unreadable)).toBe("WEBVTT\n\n");
  });

  it("drops a line that says nothing, which is a timing with no words in it", () => {
    const wordless = advancedSubStation.replace(",Line one", ",");

    expect(fromAdvancedSubStation(wordless)).toBe("WEBVTT\n\n");
  });

  it("leaves out a vector drawing rather than writing its coordinates as words", () => {
    const drawn = advancedSubStation.replace(
      "Line one",
      "{\\p1}m 0 0 l 100 0 100 100 0 100{\\p0}Line one",
    );

    expect(fromAdvancedSubStation(drawn)).not.toContain("m 0 0");
    expect(fromAdvancedSubStation(drawn)).toContain("Line one");
  });

  it("keeps a line after a blank one inside the same cue, since a blank line ends a cue", () => {
    const spaced = advancedSubStation.replace("Line one", "First paragraph\\N\\NSecond paragraph");

    expect(fromAdvancedSubStation(spaced)).toContain("First paragraph\nSecond paragraph");
  });

  it("writes the cues in the order they start, as WebVTT asks", () => {
    const shuffled = [
      advancedSubStation,
      "Dialogue: 0,0:00:00.50,0:00:00.90,Default,,Earlier line",
    ].join("\n");
    const converted = fromAdvancedSubStation(shuffled);

    expect(converted.indexOf("Earlier line")).toBeLessThan(converted.indexOf("Line one"));
  });

  it("keeps its own idea of a column the Format line does not name", () => {
    const partial = advancedSubStation.replace(
      "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
      "Format: Layer, Start, End, Style",
    );

    expect(fromAdvancedSubStation(partial)).toContain("Line one");
  });
});

describe("toWebVtt", () => {
  it("passes a WebVTT file through untouched", async () => {
    const source = "WEBVTT\n\n00:00:01.000 --> 00:00:02.000\nLine\n";

    expect(await toWebVtt(source, "vtt")).toBe(source);
  });

  it("adds the header to a file that somehow lacks one", async () => {
    expect(
      (await toWebVtt("00:00:01.000 --> 00:00:02.000\nLine", "vtt")).startsWith("WEBVTT"),
    ).toBe(true);
  });

  it("converts SubRip", async () => {
    expect(await toWebVtt(subRip, "srt")).toContain("00:00:01.000 --> 00:00:03.500");
  });

  it("converts Advanced SubStation", async () => {
    expect(await toWebVtt(advancedSubStation, "ass")).toContain("Line one");
  });

  it("converts SubStation Alpha the same way", async () => {
    expect(await toWebVtt(advancedSubStation, "ssa")).toContain("Line one");
  });
});

describe("real-world awkward files", () => {
  it("reads a SubRip file carrying everything real ones carry", async () => {
    expect(await toWebVtt(fixture("awkward.srt"), "srt")).toBe(
      [
        "WEBVTT",
        "",
        "1",
        "00:00:01.000 --> 00:00:02.500",
        "<i>Where were you?</i>",
        "",
        "2",
        "00:00:02.000 --> 00:00:04.000",
        "- At the shop.",
        "- Again?",
        "",
        "3",
        "00:00:05.000 --> 00:00:06.000",
        "No number above me",
        "",
        "4",
        "00:00:07.000 --> 00:00:09.000",
        "First half",
        "Second half",
        "",
        "5",
        "00:00:10.000 --> 00:00:11.000",
        '<font color="#ffff00">Coordinates</font>',
        "",
      ].join("\n"),
    );
  });

  it("reads an Advanced SubStation script's words, leaving out drawings and unreadable lines", async () => {
    expect(await toWebVtt(fixture("awkward.ass"), "ass")).toBe(
      [
        "WEBVTT",
        "",
        "1",
        "00:00:01.000 --> 00:00:04.000",
        "CLOSED",
        "",
        "2",
        "00:00:03.000 --> 00:00:05.000",
        "Well, that was quick",
        "wasn't it?",
        "",
        "3",
        "00:00:06.000 --> 00:00:08.000",
        "Sliding in",
        "",
        "4",
        "00:00:09.000 --> 00:00:10.000",
        "Up top, in a style nobody defined",
        "",
      ].join("\n"),
    );
  });

  it("reads an old SubStation Alpha script with no events format and carriage returns", async () => {
    expect(await toWebVtt(fixture("awkward.ssa"), "ssa")).toBe(
      [
        "WEBVTT",
        "",
        "1",
        "00:00:01.000 --> 00:00:03.000",
        "Old, at the top",
        "",
        "2",
        "00:00:04.000 --> 00:00:05.000",
        "Bottom left",
        "",
      ].join("\n"),
    );
  });
});
