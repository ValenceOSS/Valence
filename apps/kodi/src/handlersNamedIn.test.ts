import { describe, expect, it } from "vitest";
import { handlersNamedIn } from "@ValenceKodi/handlersNamedIn";

describe("handlersNamedIn", () => {
  const known = new Set(["common.search", "kodi.signIn.signInToValence", "kodi.quality"]);

  it("finds the handlers quoted in Python and written into templates", () => {
    const source = [
      'say("common.search")',
      'label="{{kodi.quality}}"',
      'say("kodi.signIn.signInToValence", {"name": name})',
    ].join("\n");

    expect(handlersNamedIn(source, known)).toEqual([
      "common.search",
      "kodi.signIn.signInToValence",
      "kodi.quality",
    ]);
  });

  it("leaves out quoted text that is not one of Valence’s strings", () => {
    expect(handlersNamedIn('get("Container.Refresh") or "common.nothing"', known)).toEqual([]);
  });
});
