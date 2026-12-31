import { describe, expect, it } from "vitest";
import { discOfFolder } from "@ValenceServer/books/discOfFolder";

describe("discOfFolder", () => {
  it("reads the disc a folder is named for, however it is written", () => {
    expect(discOfFolder("CD1")).toBe(1);
    expect(discOfFolder("cd 02")).toBe(2);
    expect(discOfFolder("Disc 3")).toBe(3);
    expect(discOfFolder("Disk_12")).toBe(12);
  });

  it("says nothing of a folder named for something else", () => {
    expect(discOfFolder("Dune")).toBeNull();
    expect(discOfFolder("CD1 Extras")).toBeNull();
    expect(discOfFolder("Discworld 1")).toBeNull();
  });
});
