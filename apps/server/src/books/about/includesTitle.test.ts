import { describe, expect, it } from "vitest";
import { includesTitle } from "@ValenceServer/books/about/includesTitle";

describe("includesTitle", () => {
  it("knows a book and a collection holding it, but not one whose title only shares a word", () => {
    expect(includesTitle("Animal Farm", "Animal Farm")).toBe(true);
    expect(includesTitle("1984 / Animal Farm", "Animal Farm")).toBe(true);
    expect(includesTitle("Farm Animals", "Animal Farm")).toBe(false);
    expect(includesTitle("Homage to Catalonia", "Animal Farm")).toBe(false);
  });
});
