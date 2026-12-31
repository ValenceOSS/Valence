import { describe, expect, it } from "vitest";
import { isInRenditionDirectory } from "@ValenceServer/library/isInRenditionDirectory";
import { reencodePathsFor } from "@ValenceServer/reencode/reencodePathsFor";

const LIBRARY = "/Users/dan/Flux/Movies";

const original = `${LIBRARY}/Azkaban (2004)/Azkaban (2004).mkv`;

describe("reencodePathsFor", () => {
  it("keeps one folder at the top of the library rather than one beside each film", () => {
    const paths = reencodePathsFor(LIBRARY, original, "abc");

    expect(paths.directory).toBe("/Users/dan/Flux/Movies/.valence");
  });

  it("keeps the original container, which is what protects the row and its watch progress", () => {
    const paths = reencodePathsFor(LIBRARY, original, "abc");

    expect(paths.output.endsWith(".mkv")).toBe(true);
    expect(paths.aside.endsWith(".mkv")).toBe(true);
  });

  it("puts everything somewhere the scanner will not look", () => {
    const paths = reencodePathsFor(LIBRARY, original, "abc");

    expect(isInRenditionDirectory(paths.output)).toBe(true);
    expect(isInRenditionDirectory(paths.aside)).toBe(true);
    expect(isInRenditionDirectory(paths.sample)).toBe(true);
  });

  it("tells the encode, the original and the sample apart", () => {
    const paths = reencodePathsFor(LIBRARY, original, "abc");

    expect(new Set([paths.output, paths.aside, paths.sample]).size).toBe(3);
  });

  it("gives two re-encodes of one film paths of their own", () => {
    expect(reencodePathsFor(LIBRARY, original, "abc").output).not.toBe(
      reencodePathsFor(LIBRARY, original, "def").output,
    );
  });

  it("copes with a library root somebody wrote a trailing slash on", () => {
    expect(reencodePathsFor(`${LIBRARY}/`, original, "abc").directory).toBe(
      "/Users/dan/Flux/Movies/.valence",
    );
  });

  it("copes with a file that has no extension at all", () => {
    expect(reencodePathsFor(LIBRARY, `${LIBRARY}/X/X`, "abc").output).toBe(
      "/Users/dan/Flux/Movies/.valence/abc",
    );
  });
});
