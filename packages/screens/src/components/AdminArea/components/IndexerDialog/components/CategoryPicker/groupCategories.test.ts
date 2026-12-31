import { describe, expect, it } from "vitest";
import { groupCategories } from "@ValenceScreens/components/AdminArea/components/IndexerDialog/components/CategoryPicker/groupCategories";

const category = (id: number, name: string) => ({ id, name, subcategories: [] });

describe("groupCategories", () => {
  it("groups categories by what their names say they are part of, beside that category itself", () => {
    const groups = groupCategories([
      category(2000, "Movies"),
      category(5000, "TV"),
      category(100_001, "Movies/DVD"),
      category(100_002, "Movies/Dubs/Dual Audio"),
      category(100_003, "TV/HD"),
    ]);

    expect(groups.map((group) => group.name)).toEqual(["Movies", "TV"]);
    expect(groups[0]?.categories.map((one) => one.shown)).toEqual([
      "Movies",
      "DVD",
      "Dubs/Dual Audio",
    ]);
    expect(groups[0]?.categories[1]?.category.name).toBe("Movies/DVD");
  });

  it("makes a group of one of a category nothing else is part of", () => {
    expect(groupCategories([category(4000, "PC")])).toEqual([
      { name: "PC", categories: [{ category: category(4000, "PC"), shown: "PC" }] },
    ]);
  });
});
