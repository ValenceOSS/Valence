import { describe, expect, it } from "vitest";
import { perRowOf } from "@ValenceLabs/core/components/FileManager/perRowOf";

const itemAt = (top: number) => {
  const item = document.createElement("div");
  item.dataset["entry"] = String(top);
  Object.defineProperty(item, "offsetTop", { value: top });
  return item;
};

describe("perRowOf", () => {
  it("counts the items on the first line", () => {
    const grid = document.createElement("div");
    grid.append(itemAt(0), itemAt(0), itemAt(0), itemAt(90), itemAt(90));
    expect(perRowOf(grid)).toBe(3);
  });

  it("is one where there is nothing", () => {
    expect(perRowOf(null)).toBe(1);
  });
});
