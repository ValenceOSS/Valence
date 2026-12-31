import { describe, expect, it } from "vitest";
import { titleHeardIn } from "@ValenceServer/chapters/titleHeardIn";

describe("titleHeardIn", () => {
  it.each([
    ["Chapter seven. The Storm. It had been raining for days.", "Chapter 7: The Storm"],
    ["Chapter 7: The Storm. It had been raining.", "Chapter 7: The Storm"],
    ["Chapter Twenty-One, The Long Road Home. She walked.", "Chapter 21: The Long Road Home"],
    ["Chapter seven. It had been raining for days when they came.", "Chapter 7"],
    ["Part one. Chapter one. Dawn. The sun rose.", "Chapter 1: Dawn"],
    ["Prologue. The night was long and nobody slept at all.", "Prologue"],
    ["Chapter one, it was raining when they came down to the harbour.", "Chapter 1"],
    ["Chapter one, The long road home. She walked.", "Chapter 1: The long road home"],
    ["CHAPTER 3", "Chapter 3"],
  ])("hears %s", (heard, title) => {
    expect(titleHeardIn(heard)).toBe(title);
  });

  it("hears none where the story just starts", () => {
    expect(titleHeardIn("It had been raining for days.")).toBeNull();
    expect(titleHeardIn("")).toBeNull();
  });
});
