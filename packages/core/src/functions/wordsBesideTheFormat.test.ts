import { describe, expect, it } from "vitest";
import { wordsBesideTheFormat } from "@ValenceCore/functions/wordsBesideTheFormat";

describe("wordsBesideTheFormat", () => {
  it.each([
    "DTS-HD Master Audio 7.1",
    "Dolby Digital 5.1",
    "DTS:X 7.1",
    "TrueHD Atmos 7.1",
    "E-AC-3 5.1 @ 640 kbps",
    "English 5.1",
    "Surround 5.1 48kHz",
    "AC-3 5.1",
    "AC3 5.1ch 448 kb/s",
    "DTS-HD MA 7.1 / 48 kHz / 4123 kbps / 24-bit",
    "TrueHD 7.1.4 Atmos",
    "FLAC 44.1kHz 6 channels",
    "Track 2 (DTS 5.1)",
    "DD5.1",
    "DDP5.1 640kbps",
    "DTS-HD MA5.1",
    "DTS-HDMA7.1",
    "AC3 5.1ch",
    "DD+5.1Surround",
    "",
  ])('finds nothing beside the format in "%s"', (title) => {
    expect(wordsBesideTheFormat(title, ["English", "eng"]).trim()).toBe("");
  });

  it("takes out a language name of several words, and only where all of it is there", () => {
    expect(wordsBesideTheFormat("Tiếng Việt DTS 7.1", ["Tiếng Việt", "Vietnamese"])).toBe("");
    expect(wordsBesideTheFormat("Tiếng 5.1", ["Tiếng Việt"])).toBe("tiếng");
  });

  it("finds nothing where there is no title", () => {
    expect(wordsBesideTheFormat(null, [])).toBe("");
  });

  it.each([
    ["Commentary with the director 5.1", "commentary with the director"],
    ["Audio Description", "description"],
    ["VFQ DTS 5.1", "vfq"],
    ["Version E 5.1", "version e"],
    ["Original 1977 Mix DTS 7.1", "original 1977 mix"],
    ["Version 1.2 DTS 7.1", "version 1 2"],
    ["Mix 2 AC-3 5.1 640kbps", "mix 2"],
    ["Коментар 5.1", "коментар"],
  ])('keeps what sets "%s" apart', (title, left) => {
    expect(wordsBesideTheFormat(title, ["English"])).toBe(left);
  });
});
