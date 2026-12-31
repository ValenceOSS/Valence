import { describe, expect, it } from "vitest";
import { toListMessage } from "@ValenceI18n/toListMessage";
import { toMessage } from "@ValenceI18n/toMessage";

describe("toListMessage", () => {
  it("names one thing alone", () => {
    expect(toListMessage(["Alien"]).message).toBe("Alien");
  });

  it('names two with "and" between them', () => {
    expect(toListMessage(["Alien", "Heat"]).message).toBe("Alien and Heat");
  });

  it('names several with commas and "and" before the last', () => {
    expect(toListMessage(["The Wire", "Alien", "Heat"]).message).toBe("The Wire, Alien and Heat");
  });

  it("takes messages as well as names", () => {
    expect(
      toListMessage([
        toMessage("common.count.episodes", { count: 3 }),
        toMessage("common.count.films", { count: 1 }),
      ]).message,
    ).toBe("3 episodes and 1 film");
  });
});
