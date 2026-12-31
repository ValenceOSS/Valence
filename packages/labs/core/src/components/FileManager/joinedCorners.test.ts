import { describe, expect, it } from "vitest";
import { joinedCorners } from "@ValenceLabs/core/components/FileManager/joinedCorners";

const entries = ["a", "b", "c", "d"].map((id) => ({ id, name: id, kind: "file" as const }));
const picked = (ids: string[]) => (entry: { id: string }) => ({ pressed: ids.includes(entry.id) });

describe("joinedCorners", () => {
  it("squares the corners a run of selected lines shares", () => {
    const props = picked(["a", "b", "c"]);
    expect(joinedCorners(entries, 0, props)).toBe("rounded-b-none");
    expect(joinedCorners(entries, 1, props)).toBe("rounded-t-none rounded-b-none");
    expect(joinedCorners(entries, 2, props)).toBe("rounded-t-none");
  });

  it("leaves a lone or unselected line round", () => {
    expect(joinedCorners(entries, 3, picked(["b", "d"]))).toBe("");
    expect(joinedCorners(entries, 0, picked(["b"]))).toBe("");
  });
});
