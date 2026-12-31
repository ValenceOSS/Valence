import { describe, expect, it } from "vitest";
import { FILMS } from "@ValenceLabsSite/pages/media/FILMS";
import { filmOf } from "@ValenceLabsSite/pages/media/filmOf";

describe("filmOf", () => {
  it("finds a film by its id", () => {
    expect(filmOf("interstellar").title).toBe("Interstellar");
  });

  it("falls back to the first film", () => {
    expect(filmOf("missing")).toBe(FILMS[0]);
  });
});
