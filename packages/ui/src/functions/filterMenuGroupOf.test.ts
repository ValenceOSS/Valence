import { describe, expect, it, vi } from "vitest";
import { filterMenuGroupOf } from "@ValenceUI/filterMenuGroupOf";

describe("filterMenuGroupOf", () => {
  it("lets a kind that allows one answer choose any, keeping the other kinds’ choices", () => {
    const onChange = vi.fn();
    const group = filterMenuGroupOf(
      { name: "Decade", options: [{ id: "decade:1990", label: "1990s" }], isSingle: true },
      new Set(["decade:1990", "genre:Drama"]),
      onChange,
    );

    expect(group).toMatchObject({ name: "Decade", selectedId: "decade:1990" });

    if ("onSelect" in group) {
      group.onSelect("");
    }

    expect(onChange).toHaveBeenCalledWith(new Set(["genre:Drama"]));
  });

  it("lets a kind that allows several tick and untick each", () => {
    const onChange = vi.fn();
    const group = filterMenuGroupOf(
      { name: "Genre", options: [{ id: "genre:Drama", label: "Drama" }] },
      new Set(),
      onChange,
    );

    if ("onToggle" in group) {
      group.onToggle("genre:Drama", true);
    }

    expect(onChange).toHaveBeenCalledWith(new Set(["genre:Drama"]));
  });

  it("keeps each choice’s own mark and detail, and gives any its own where the kind has them", () => {
    const group = filterMenuGroupOf(
      {
        name: "Status",
        options: [{ id: "status:failed", label: "Failed", icon: "dot", detail: "2" }],
        isSingle: true,
        any: { detail: "9" },
      },
      new Set(),
      vi.fn(),
    );

    expect(group.options).toEqual([
      { id: "", label: "Any", detail: "9" },
      { id: "status:failed", label: "Failed", icon: "dot", detail: "2" },
    ]);
  });
});
