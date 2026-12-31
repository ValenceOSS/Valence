import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useLibrariesByOrigin } from "@ValenceScreens/linking/useLibrariesByOrigin";

vi.mock("@ValenceClient/linking/useOriginOf", () => ({
  useOriginOf: () => (libraryId: string) =>
    libraryId.startsWith("their") ? { id: "friend", name: "Friend’s server" } : null,
}));
vi.mock("@ValenceScreens/linking/useCardOrigin", () => ({
  useCardOrigin: () => () => ({}),
}));
vi.mock("@ValenceScreens/linking/useHereMark", () => ({
  useHereMark: () => ({
    initial: "V",
    colour: "#3a8ee8",
    ink: "#ffffff",
    label: "From Valence",
    pictureUrl: null,
  }),
}));

describe("useLibrariesByOrigin", () => {
  it("gathers libraries by the server each comes from, this server first", () => {
    const groupsOf = renderHook(() => useLibrariesByOrigin()).result.current;

    expect(
      groupsOf([
        { id: "their-anime" },
        { id: "films" },
        { id: "their-films" },
        { id: "shows" },
      ]).map((group) => [group.name, group.libraries.map((one) => one.id)]),
    ).toEqual([
      ["This server", ["films", "shows"]],
      ["Friend’s server", ["their-anime", "their-films"]],
    ]);
  });

  it("marks this server’s own libraries with this server’s face", () => {
    const groupsOf = renderHook(() => useLibrariesByOrigin()).result.current;

    expect(groupsOf([{ id: "films" }])[0]?.mark).toMatchObject({ initial: "V", colour: "#3a8ee8" });
  });
});
