import { describe, expect, it } from "vitest";
import type { Hidden } from "@ValenceContracts/schemas/Hidden";
import { hiddenByKind } from "@ValenceClient/library/hiddenByKind";

const entry = (title: string, overrides: Partial<Hidden> = {}): Hidden => ({
  kind: "item",
  subjectId: "9c858901-8a57-4791-81fe-4c455b099bc9",
  title,
  hiddenAt: "2026-09-16T00:00:00.000Z",
  artworkMediaId: null,
  libraryKind: null,
  libraryFlavour: null,
  ...overrides,
});

describe("hiddenByKind", () => {
  it("gives every kind a library is of, in the order kinds are shown, even with nothing hidden", () => {
    expect(hiddenByKind([{ kind: "music" }, { kind: "movies" }], [])).toEqual([
      { kind: "movies", hidden: [] },
      { kind: "music", hidden: [] },
    ]);
  });

  it("puts each hidden title under its own kind, in the order it was given", () => {
    const film = entry("A film", { libraryKind: "movies" });
    const show = entry("A show", { kind: "series", libraryKind: "shows" });
    const another = entry("Another film", { libraryKind: "movies" });

    expect(hiddenByKind([{ kind: "movies" }, { kind: "shows" }], [film, show, another])).toEqual([
      { kind: "movies", hidden: [film, another] },
      { kind: "shows", hidden: [show] },
    ]);
  });

  it("adds a kind a hidden title still names where no library is of it", () => {
    const song = entry("A song", { libraryKind: "music" });

    expect(hiddenByKind([{ kind: "movies" }], [song])).toEqual([
      { kind: "movies", hidden: [] },
      { kind: "music", hidden: [song] },
    ]);
  });

  it("leaves out a whole library hidden", () => {
    expect(
      hiddenByKind(
        [{ kind: "shows" }],
        [entry("Shows", { kind: "library", libraryKind: "shows" })],
      ),
    ).toEqual([{ kind: "shows", hidden: [] }]);
  });

  it("puts a title whose kind is not known under the first kind shown", () => {
    const unsaid = entry("An old title");
    const strange = entry("A strange title", { libraryKind: "podcasts" });

    expect(hiddenByKind([{ kind: "music" }, { kind: "shows" }], [unsaid, strange])).toEqual([
      { kind: "shows", hidden: [unsaid, strange] },
      { kind: "music", hidden: [] },
    ]);
  });

  it("puts a title whose kind is not known under films where no kind is shown", () => {
    const unsaid = entry("An old title");

    expect(hiddenByKind([], [unsaid])).toEqual([{ kind: "movies", hidden: [unsaid] }]);
  });

  it("gives nothing where there are no libraries and nothing hidden", () => {
    expect(hiddenByKind([], [])).toEqual([]);
  });
});
